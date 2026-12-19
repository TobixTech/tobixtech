const assert = require("node:assert/strict")
const { readFileSync } = require("node:fs")
const { test } = require("node:test")
const { runInNewContext } = require("node:vm")
const ts = require("typescript")

function load(path, imports) {
  const source = readFileSync(path, "utf8")
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  })
  const exports = {}
  runInNewContext(outputText, {
    exports, Request, Response, URL, console,
    require(name) {
      assert.ok(Object.hasOwn(imports, name), `Unexpected import: ${name}`)
      return imports[name]
    },
  }, { filename: path })
  return exports
}

const origin = "https://booking.test"
const request = (path, method = "GET", body, source = origin) => Object.assign(
  new Request(origin + path, {
    method, headers: { origin: source }, body: body === undefined ? undefined : JSON.stringify(body),
  }),
  { nextUrl: new URL(origin + path) },
)

function fixture(user, service = () => assert.fail("Unauthorized request reached the service client")) {
  const auth = { createClient: async () => ({ auth: { getUser: async () => ({ data: { user } }) } }) }
  const roles = load("lib/admin-role.ts", {})
  const admin = load("lib/admin-auth.ts", { "@/lib/admin-role": roles, "@/lib/supabase/server": auth })
  const booking = load("lib/booking-owner.ts", { "server-only": {}, "@/lib/supabase/server": auth })
  return {
    admin, booking,
    route(path) {
      return load(`app/api/${path}/route.ts`, {
        "@/lib/admin-auth": admin,
        "@/lib/booking-owner": booking,
        "@/lib/email": { sendEmail: () => assert.fail("Unauthorized request reached email delivery") },
        "@/lib/supabase/service": { createServiceClient: service },
        "@/lib/merge-core": {},
        "next/server": { NextResponse: Response },
      })
    },
  }
}

const student = { id: "test-student", email_confirmed_at: "2026-01-01", email: "student@example.test",
  user_metadata: { role: "admin" } }

test("signed-out users and ordinary students cannot read or write admin booking routes", async () => {
  for (const user of [null, student]) {
    const f = fixture(user)
    const merge = f.route("admin/merge")
    const accommodation = f.route("accommodation/request/admin")
    for (const response of await Promise.all([
      merge.GET(),
      merge.POST(request("/api/admin/merge", "POST", {})),
      accommodation.GET(request("/api/accommodation/request/admin")),
      accommodation.PATCH(request("/api/accommodation/request/admin", "PATCH", {})),
    ])) {
      assert.equal(response.status, 403)
      assert.equal(response.headers.get("Cache-Control"), "private, no-store")
    }
  }
})

test("an administrator can read booking proposals but cross-site writes are rejected", async () => {
  const admin = { ...student, app_metadata: { role: "admin" } }
  const f = fixture(admin, () => ({ from: () => ({ select: () => ({ order: () => ({
    limit: async () => ({ data: [{ id: "test-proposal" }] }),
  }) }) }) }))
  const handler = f.route("admin/merge")
  const response = await handler.GET()
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { ok: true, proposals: [{ id: "test-proposal" }] })
  assert.equal((await handler.POST(request("/api/admin/merge", "POST", {}, "https://other.test"))).status, 403)
})

test("student requests cannot enable assistant or administrator privileges from request fields", async () => {
  const f = fixture(student)
  assert.equal((await f.route("booking/merge-suggestions").GET(request("/?admin=1&code=FIXTURE"))).status, 403)
  assert.equal((await f.route("booking/merge-propose").POST(request("/", "POST", {
    sourceCode: "FIXTURE-A", targetCode: "FIXTURE-B", proposedBy: "admin",
  }))).status, 403)
})

test("booking ownership requires the exact user, group, and paid status", async () => {
  const { booking } = fixture(student)
  const conditions = new Map()
  const query = {
    select: () => query,
    eq(name, value) { conditions.set(name, value); return query },
    limit: () => query,
    maybeSingle: async () => ({
      data: conditions.get("auth_user_id") === student.id && conditions.get("group_id") === "owned-group"
        && conditions.get("payment_status") === "paid" ? { id: "paid-slot" } : null,
    }),
  }
  const db = { from: () => query }
  assert.equal(await booking.ownsPaidBookingSlot(db, student.id, "owned-group"), true)
  assert.equal(await booking.ownsPaidBookingSlot(db, "another-student", "owned-group"), false)
  assert.equal(await booking.ownsPaidBookingSlot(db, student.id, "another-group"), false)
})
