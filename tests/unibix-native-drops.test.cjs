const { test } = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const vm = require("node:vm")
const ts = require("typescript")

const code = ts.transpileModule(fs.readFileSync("app/api/drops/route.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
const url = "https://tobixfuoye.com.ng/api/drops"
const verifiedStudent = { userId: "11111111-1111-4111-8111-111111111111" }

function fixture({ native = true, active = true, mobile = verifiedStudent } = {}) {
  const exports = {}
  const reads = []
  const filters = []
  let cookieChecks = 0
  vm.runInNewContext(code, {
    exports, URL, process: { env: { UNIBIX_NATIVE_DROPS_ENABLED: native ? "1" : undefined } },
    require(id) {
      if (id === "next/server") return { NextResponse: Response }
      if (id === "@/lib/unibix/identity") return { mobileIdentity: async () => mobile }
      if (id === "@/lib/supabase/server") return { createClient: async () => {
        cookieChecks++
        return { auth: { getUser: async () => ({ data: { user: { id: verifiedStudent.userId, email_confirmed_at: "confirmed" } } }) } }
      } }
      if (id === "@/lib/supabase/service") return { createServiceClient: () => ({
        from(table) {
          reads.push(table)
          const query = {
            select: () => query, order: () => query, limit: () => query,
            eq(key, value) { filters.push([table, key, value]); return query },
            async maybeSingle() { return { data: table === "drops_settings" ? { enabled: active } : null } },
          }
          return query
        },
      }) }
      return require(id)
    },
  })
  const bearer = new Request(url, { headers: { Authorization: "Bearer app-session" } })
  return { ...exports, bearer, reads, filters, cookieChecks: () => cookieChecks }
}

test("a verified native session sees a paused state when native Drops is off", async () => {
  const f = fixture({ native: false })
  const result = await f.GET(f.bearer)
  assert.equal(result.status, 200)
  assert.deepEqual(await result.json(), { award: null, availability: "paused" })
  assert.deepEqual(f.reads, [])
  assert.equal((await f.POST(f.bearer)).status, 503)
})

test("an invalid native bearer receives 401 and never falls back to the browser cookie", async () => {
  const f = fixture({ mobile: null, native: false })
  assert.equal((await f.GET(f.bearer)).status, 401)
  assert.equal(f.cookieChecks(), 0)
  assert.deepEqual(f.reads, [])
})

test("a paused Drops program keeps both verified mobile and web sessions signed in", async () => {
  for (const browser of [false, true]) {
    const f = fixture({ active: false })
    const result = await f.GET(browser ? new Request(url) : f.bearer)
    assert.deepEqual(await result.json(), { award: null, availability: "paused" })
    assert.deepEqual(f.reads, ["drops_settings"])
  }
})

test("an open Drops inbox still scopes award reads to the verified owner", async () => {
  const f = fixture()
  const result = await f.GET(f.bearer)
  assert.deepEqual(await result.json(), { award: null })
  assert.ok(f.filters.some(([table, name, value]) =>
    table === "drops_awards" && name === "user_id" && value === verifiedStudent.userId))
})
