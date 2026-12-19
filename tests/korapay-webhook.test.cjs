// Run: node --test tests/korapay-webhook.test.cjs
// Isolated callback regression: local mock key, no network or database.
const test = require("node:test");
const assert = require("node:assert/strict");
const { createHmac } = require("node:crypto");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

function transpile(file, modules = {}) {
  const source = readFileSync(path.join(__dirname, "..", file), "utf8");
  const { outputText, diagnostics } = ts.transpileModule(source, {
    compilerOptions: {
      esModuleInterop: true,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
    reportDiagnostics: true,
  });
  assert.deepEqual(diagnostics, []);
  const exports = {};
  new Function("require", "exports", outputText)(
    (name) => Object.hasOwn(modules, name) ? modules[name] : require(name),
    exports,
  );
  return exports;
}

test("Kora verifies signed, settled, matching charges before transactional reconciliation", async () => {
  const previousSecret = process.env.KORAPAY_SECRET_KEY;
  const previousWebhookSecret = process.env.KORAPAY_WEBHOOK_SECRET;
  const originalFetch = global.fetch;
  const key = "local-test-fixture-not-a-merchant-key";
  process.env.KORAPAY_SECRET_KEY = key;
  delete process.env.KORAPAY_WEBHOOK_SECRET;

  try {
    const payments = transpile("lib/korapay.ts");
    const reference = "TBX-KORA-abcd1234-1234-4123-abcd-123412341234";
    const bookingId = "a9ab6040-60c7-4080-9329-a5cd507db18e";
    const data = { reference, amount: 1000, currency: "NGN", status: "success" };
    const envelope = { event: "charge.success", data };
    const mac = (body) => createHmac("sha256", key).update(body).digest("hex");
    let verified = { ...data, amount: "1000.00", amount_paid: "1000.00" };
    let gatewayStatus = 200;
    let booking = { id: bookingId, amount: 1000, currency: "NGN" };
    let reconcile = { data: "paid", error: null };
    let lookups = 0;
    let reads = 0;
    const commits = [];

    global.fetch = async (url, options) => {
      reads++;
      assert.equal(url, "https://api.korapay.com/merchant/api/v1/charges/" + reference);
      assert.equal(options.method ?? "GET", "GET");
      assert.equal(options.headers.Authorization, "Bearer " + key);
      assert.equal(options.redirect, "error");
      assert.equal(options.cache, "no-store");
      return Response.json({ status: gatewayStatus === 200, data: verified }, { status: gatewayStatus });
    };
    const route = transpile("app/api/korapay/webhook/route.ts", {
      "next/server": { NextResponse: { json: Response.json } },
      "@/lib/korapay": payments,
      "@/lib/supabase/service": {
        createServiceClient() {
          return {
            from(table) {
              assert.equal(table, "booking_payments");
              const filters = [];
              return { select() { return this; }, eq(k, v) { filters.push([k, v]); return this; },
                async maybeSingle() {
                  lookups++;
                  assert.deepEqual(filters, [["provider", "korapay"], ["paystack_reference", reference]]);
                  return { data: booking, error: null };
                } };
            },
            async rpc(name, args) {
              assert.equal(name, "unibix_reconcile_korapay_booking");
              commits.push(args);
              return reconcile;
            },
          };
        },
      },
    });
    const send = (body, signature) => route.POST(new Request("https://example.invalid", {
      method: "POST",
      headers: signature ? { "x-korapay-signature": signature } : {},
      body: JSON.stringify(body, null, 2),
    }));
    const signed = (body) => send(body, mac(JSON.stringify(body.data)));

    assert.equal((await send(null)).status, 400);
    assert.equal((await send({ event: "charge.success", data: [] })).status, 400);
    assert.equal((await send(envelope)).status, 401);
    assert.equal((await send(envelope, mac(JSON.stringify(envelope)))).status, 401);
    assert.equal((await signed({ event: "charge.failed", data: { ...data, status: "failed" } })).status, 200);
    assert.equal((await signed({ ...envelope, data: { ...data, reference: "another-product" } })).status, 200);
    assert.equal((await signed({ ...envelope, data: { ...data, currency: "USD" } })).status, 409);
    assert.equal(lookups, 0);
    assert.equal(reads, 0);
    assert.equal(commits.length, 0);

    booking = null;
    assert.equal((await signed(envelope)).status, 503);
    assert.equal(reads, 0);
    booking = { id: bookingId, amount: 1000, currency: "NGN" };
    assert.equal((await signed({ ...envelope, data: { ...data, amount: 999 } })).status, 409);
    assert.equal(reads, 0);

    gatewayStatus = 503;
    assert.equal((await signed(envelope)).status, 503);
    gatewayStatus = 200;
    const good = { ...verified };
    for (const [changes, expected] of [
      [{ status: "pending" }, 503],
      [{ reference: "another-ref" }, 409],
      [{ currency: "USD" }, 409],
      [{ amount: "1001.00" }, 409],
      [{ amount_paid: "999.50" }, 409],
      [{ amount_paid: undefined }, 409],
    ]) {
      verified = { ...good, ...changes };
      assert.equal((await signed(envelope)).status, expected);
    }
    assert.equal(commits.length, 0);

    verified = good;
    reconcile = { data: null, error: { message: "DB unavailable" } };
    assert.equal((await signed(envelope)).status, 503);
    reconcile = { data: "paid", error: null };
    const success = await signed(envelope);
    assert.equal(success.status, 200);
    assert.deepEqual(await success.json(), { received: true });
    reconcile = { data: "already", error: null };
    assert.equal((await signed(envelope)).status, 200);
    reconcile = { data: "conflict", error: null };
    assert.equal((await signed(envelope)).status, 409);
    assert.equal(commits.length, 4);
    assert.deepEqual(commits[0], { p_payment: bookingId, p_reference: reference, p_amount: 1000, p_currency: "NGN" });
    assert.deepEqual(commits[0], commits[1]);
  } finally {
    global.fetch = originalFetch;
    if (previousSecret === undefined) delete process.env.KORAPAY_SECRET_KEY;
    else process.env.KORAPAY_SECRET_KEY = previousSecret;
    if (previousWebhookSecret === undefined) delete process.env.KORAPAY_WEBHOOK_SECRET;
    else process.env.KORAPAY_WEBHOOK_SECRET = previousWebhookSecret;
  }
});
