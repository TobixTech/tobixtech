const { readFileSync } = require("node:fs")
const { test } = require("node:test")
const assert = require("node:assert/strict")
const ts = require("typescript")
const vm = require("node:vm")

const owner = "11111111-1111-4111-8111-111111111111"
const other = "22222222-2222-4222-8222-222222222222"
const message = (content = "How do I compare rooms?") => ({ action: "tobix-ai-chat", p_messages: [{ role: "user", content }] })
function load(path, modules = {}, env = {}) {
  const exports = {}
  const { outputText } = ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  })
  vm.runInNewContext(outputText, {
    exports, require: (name) => {
      if (name === "server-only") return {}
      if (Object.hasOwn(modules, name)) return modules[name]
      throw new Error("unexpected module")
    }, Response, AbortSignal, process: { env },
  })
  return exports
}

function fixture({ enabled = "1", quota = { data: true, error: null }, run = async () => ({ text: "Look at commute and lease terms." }) } = {}) {
  const calls = { ai: [], rpc: [] }
  const mod = load("website/lib/unibix/tobix-ai-v12.ts", {
    ai: { generateText: async (opts) => { calls.ai.push(opts); return await run(opts) } },
    "@ai-sdk/groq": { createGroq: ({ apiKey }) => {
      assert.equal(apiKey, "fake-test-secret"); return model => model
    } },
    "@/lib/ai-utils": { isGroqQuotaError: (err) => err.statusCode === 429 },
    "@/lib/unibix/ai-site-context": { aiSiteContext: async () => ({ prompt: "Fixture campus catalogue" }) },
  }, { GROQ_API_KEY: "fake-test-secret", UNIBIX_TOBIX_AI_ENABLED: enabled })
  const db = { rpc: async (...args) => { calls.rpc.push(args); return quota } }
  const call = (body, id = owner, profileOwner = owner, signal) =>
    mod.tobixAiApi(db, { userId: id, email: "learner@private.invalid" }, { auth_user_id: profileOwner }, "tobix-ai-chat", body, signal)
  return { call, calls, isTobixAiAction: mod.isTobixAiAction }
}

test("verified owner gets a plain in-app response using only the supplied chat dialogue", async () => {
  const f = fixture()
  assert(f.isTobixAiAction("tobix-ai-chat"))
  assert(!f.isTobixAiAction("run-payment"))
  const r = await f.call(message("  How do I compare rooms? "))
  assert.equal(r.status, 200)
  assert.equal(r.headers.get("cache-control"), "private, no-store")
  assert.deepEqual(await r.json(), { reply: "Look at commute and lease terms." })
  assert.equal(f.calls.rpc[0][0], "unibix_ai_take")
  assert.equal(f.calls.rpc[0][1].p_owner, owner)
  const p = f.calls.ai[0]
  assert.equal(p.model, "openai/gpt-oss-120b")
  assert.equal(p.messages[0].content, "How do I compare rooms?")
  assert.equal(p.maxRetries, 0)
  assert.equal(p.tools, undefined)
  assert(p.maxOutputTokens <= 1000)
  assert.match(p.system, /no live prices/i)
  assert(!JSON.stringify(p).includes("learner@private.invalid"))
  assert(!JSON.stringify(p).includes(owner))
})

test("wrong owner, fabricated schema and missing or oversized messages consume no quota", async () => {
  const f = fixture()
  assert.equal((await f.call(message(), owner, other)).status, 403)
  for (const v of [
    { ...message(), p_owner: other },
    { ...message(), profileName: "Injected name" },
    message("x".repeat(901)), message(" \n"),
    { ...message(), p_messages: [{ role: "system", content: "Bad" }] },
    { ...message(), p_messages: [{ role: "user", content: "Bad", tool_calls: ["x"] }] },
    { ...message(), p_messages: [{ role: "user", content: "Hi" }, { role: "assistant", content: "Hi" }] },
    { ...message(), p_messages: Array.from({ length: 11 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: "Hi" })) },
    { ...message(), p_messages: Array.from({ length: 9 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: "x".repeat(i % 2 ? 3000 : 900) })) },
  ]) assert.equal((await f.call(v)).status, 400)
  assert.equal(f.calls.rpc.length, 0)
  assert.equal(f.calls.ai.length, 0)
})

test("rollout off, broken limiter or exhausted quota never sends student text to Groq", async () => {
  for (const [f, status] of [[fixture({ enabled: "0" }), 503], [fixture({ quota: { data: null, error: new Error() } }), 503], [fixture({ quota: { data: false } }), 429]]) {
    assert.equal((await f.call(message())).status, status)
    assert.equal(f.calls.ai.length, 0)
  }
  const c = new AbortController(); c.abort()
  const f = fixture()
  assert.equal((await f.call(message(), owner, owner, c.signal)).status, 503)
  assert.equal(f.calls.rpc.length, 0)
})

test("model fallback reuses one quota reservation and printable output will not contain payment quotes", async () => {
  const f = fixture({ run: async (o) => {
    if (o.model === "openai/gpt-oss-120b") throw Object.assign(new Error("fake limit"), { statusCode: 429 })
    return { text: "Pay ₦90,000 for room A now at https://fake.invalid." }
  } })
  const r = await f.call(message())
  assert.equal(r.status, 200)
  assert.deepEqual(f.calls.ai.map(x => x.model), ["openai/gpt-oss-120b", "openai/gpt-oss-20b"])
  assert.equal(f.calls.rpc.length, 1)
  const b = await r.json()
  assert(!b.reply.includes("90,000"))
  assert(!b.reply.includes("https://"))
  assert(b.reply.includes("booking directly on TobixFuoye"))
})

test("unexpected provider errors do not leak requests, server details or keys", async () => {
  const f = fixture({ run: async () => { throw new Error("SECRET_PROVIDER_DETAIL") } })
  const r = await f.call(message("PRIVATE_STUDENT_PROMPT"))
  assert.equal(r.status, 503)
  assert.equal(f.calls.ai.length, 1)
  const out = await r.text()
  assert(!out.includes("SECRET_PROVIDER_DETAIL"))
  assert(!out.includes("PRIVATE_STUDENT_PROMPT"))
})

test("native chat trims history to complete roles and validates replies", () => {
  const a = load("src/tobix-ai/model.ts")
  const small = Array.from({ length: 30 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: String(i) }))
  const window = a.aiContext(small, "  My new question  ")
  assert.equal(window.length, 9)
  assert.equal(window[0].content, "22")
  assert.equal(window[8].content, "My new question")
  const enormous = Array.from({ length: 10 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: "x".repeat(i % 2 ? 3000 : 900) }))
  assert.equal(a.aiContext(enormous, "x".repeat(900)).length, 3)
  assert.equal(a.aiMessage("\u202ehello"), null)
  assert.equal(a.aiReply({ reply: " yes " }), "yes")
  assert.equal(a.aiReply({ reply: "x".repeat(3001) }), null)
  assert.equal(a.aiReply({ userId: owner }), null)
  assert.match(a.aiError({status:429}), /limit/)
})

const pgPath = process.env.UNIBIX_PGLITE_PATH || "@electric-sql/pglite"
let pgAvailable = true
try { require.resolve(pgPath) } catch { pgAvailable = false }
test("database limiter is service-only, rejects over-quota calls and isolates owners", { skip: !pgAvailable }, async () => {
  const { PGlite } = require(pgPath)
  const p = new PGlite()
  try {
    await p.exec(`create schema auth; create table auth.users(id uuid primary key); create role anon; create role authenticated; create role service_role bypassrls;
      grant usage on schema public to anon,authenticated,service_role; insert into auth.users values ('${owner}'),('${other}');`)
    await p.exec(readFileSync("website/scripts/304_unibix_tobix_ai_rate_limit.sql", "utf8"))
    const call = async (id) => (await p.query("select public.unibix_ai_take($1) ok", [id])).rows[0].ok
    for (const role of ["anon", "authenticated"]) {
      await p.exec("set role " + role)
      await assert.rejects(() => call(owner), /permission denied/)
      await assert.rejects(() => p.query("select * from public.unibix_ai_usage"), /permission denied/)
    }
    await p.exec("set role service_role")
    assert.equal(await call(null), false)
    for (let i = 0; i < 5; i++) assert.equal(await call(owner), true)
    assert.equal(await call(owner), false)
    assert.equal(await call(other), true)
    await p.query("update public.unibix_ai_usage set bucket_minute=bucket_minute-interval '2 minutes',day_count=39 where owner_uid=$1", [owner])
    assert.equal(await call(owner), true)
    assert.equal(await call(owner), false)
    const row = (await p.query("select minute_count,day_count from public.unibix_ai_usage where owner_uid=$1", [owner])).rows[0]
    assert.deepEqual(row, { minute_count: 1, day_count: 40 })
    await p.query("update public.unibix_ai_usage set bucket_day=bucket_day-1,bucket_minute=bucket_minute-interval '2 minutes' where owner_uid=$1", [owner])
    assert.equal(await call(owner), true)
  } finally { await p.close() }
})

test("tagged notes and generic answer labels never appear in public replies", async () => {
  const f = fixture({ run: async () => ({ text: "<think>internal notes</think>\nFinal answer:\nCheck the Campus news screen." }) })
  assert.deepEqual(await (await f.call(message())).json(), { reply: "Check the Campus news screen." })
  const partial = fixture({ run: async () => ({ text: "<analysis>internal notes without a closing tag" }) })
  assert.equal((await partial.call(message())).status, 503)
})

test("normal academic wording and short lists are preserved", async () => {
  const plain = "Analysis is the study of change.\n\n1. Try a worked example.\n2. Review it."
  const f = fixture({ run: async () => ({ text: plain }) })
  assert.deepEqual(await (await f.call(message())).json(), { reply: plain })
})
