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

test("Kora callback verifies only its data object before database access", async () => {
  const previousSecret = process.env.KORAPAY_SECRET_KEY;
  const previousWebhookSecret = process.env.KORAPAY_WEBHOOK_SECRET;
  const key = "local-test-fixture-not-a-merchant-key";
  process.env.KORAPAY_SECRET_KEY = key;
  delete process.env.KORAPAY_WEBHOOK_SECRET;

  try {
    const payments = transpile("lib/korapay.ts");
    const events = [];
    const route = transpile("app/api/korapay/webhook/route.ts", {
      "next/server": { NextResponse: { json: Response.json } },
      "@/lib/korapay": payments,
      "@/lib/supabase/service": {
        createServiceClient() {
          return { from(table) {
            assert.equal(table, "payment_webhook_events");
            return { insert: async (event) => { events.push(event); return { error: null }; } };
          } };
        },
      },
    });

    const data = { reference: "mock-only", amount: 1000, currency: "NGN", status: "failed" };
    const envelope = { event: "charge.failed", data };
    const mac = (body) => createHmac("sha256", key).update(body).digest("hex");
    const send = (body, signature) => route.POST(new Request("https://example.invalid", {
      method: "POST",
      headers: signature ? { "x-korapay-signature": signature } : {},
      body: JSON.stringify(body, null, 2),
    }));

    assert.equal((await send(null)).status, 400);
    assert.equal((await send({ event: "charge.failed", data: [] })).status, 400);
    assert.equal((await send(envelope)).status, 401);
    assert.equal((await send(envelope, mac(JSON.stringify(envelope)))).status, 401);
    assert.equal(events.length, 0);

    const result = await send(envelope, mac(JSON.stringify(data)));
    assert.equal(result.status, 200);
    assert.deepEqual(await result.json(), { received: true });
    assert.equal(events.length, 1);
    assert.equal(events[0].reference, data.reference);
  } finally {
    if (previousSecret === undefined) delete process.env.KORAPAY_SECRET_KEY;
    else process.env.KORAPAY_SECRET_KEY = previousSecret;
    if (previousWebhookSecret === undefined) delete process.env.KORAPAY_WEBHOOK_SECRET;
    else process.env.KORAPAY_WEBHOOK_SECRET = previousWebhookSecret;
  }
});
