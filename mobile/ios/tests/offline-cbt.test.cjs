const test = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const ts = require("typescript")
const root = path.join(__dirname, "..")
function load(file, stubs = {}, env = process.env) {
  const js = ts.transpileModule(fs.readFileSync(path.join(root, file), "utf8"), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  } }).outputText
  const mod = { exports: {} }
  new Function("exports", "require", "module", "process", js)(
    mod.exports, k => Object.hasOwn(stubs, k) ? stubs[k] : require(k), mod, { env })
  return mod.exports
}

const model = load("src/offline-cbt/model.ts")
const fixture = (overrides = {}) => ({
  id: "math-starter", version: 1, code: "PRACTICE", title: "Starter pack", summary: "", questionCount: 2,
  kind: "offline-practice",
  questions: [
    { id: "q1", prompt: "What is twelve divided by three?", choices: ["3", "4", "12", "36"], answer: 1, explanation: "Twelve makes four groups of three." },
    { id: "q2", prompt: "How many centimetres make half a metre?", choices: ["500", "100", "25", "50"], answer: 3, explanation: "Half of one hundred centimetres is fifty." },
  ],
  ...overrides,
})

function makeStorage() {
  const kv = new Map()
  const keychain = new Map()
  const storage = load("src/offline-cbt/store.ts", {
    "./model": model,
    "react-native": { Platform: { OS: "android" } },
    "expo-secure-store": {
      WHEN_UNLOCKED_THIS_DEVICE_ONLY: 4,
      setItemAsync: async (k, v, options) => { assert.equal(options.keychainAccessible, 4); keychain.set(k, v) },
      getItemAsync: async k => keychain.get(k) ?? null,
      deleteItemAsync: async k => { keychain.delete(k) },
    },
    "../local": {
      readValue: async (db, key) => db.get(key) ?? null,
      writeValue: async (db, key, value) => { db.set(key, value) },
      removeValue: async (db, key) => { db.delete(key) },
    },
  })
  return { storage, kv, keychain }
}

test("offline pack parser rejects missing practice permission, oversized content, conflicting IDs and malformed answers", () => {
  assert.equal(model.parsePracticePack(fixture()).questions.length, 2)
  assert.equal(model.parsePracticePack(fixture({ kind: "official-timed" })), null)
  assert.equal(model.parsePracticePack(fixture({ questions: [fixture().questions[0], fixture().questions[0]] })), null)
  assert.equal(model.parsePracticePack(fixture({ questions: [{ ...fixture().questions[0], answer: 4 }, fixture().questions[1]] })), null)
  assert.equal(model.parsePracticePack(fixture({ questions: [{ ...fixture().questions[0], choices: ["A", "a ", "C", "D"] }, fixture().questions[1]] })), null)
  assert.equal(model.parsePracticePack(fixture({ questions: [{ ...fixture().questions[0], explanation: "x".repeat(2401) }, fixture().questions[1]] })), null)
  const oversized = Array.from({ length: 60 }, (_, i) => ({
    id: "q" + i, prompt: "Which row is " + i + " " + "ā".repeat(1500),
    choices: ["1", "2", "3", "4"], answer: 0, explanation: "This explanation is valid.",
  }))
  assert.equal(model.parsePracticePack(fixture({ questionCount: oversized.length, questions: oversized })), null)
  assert.equal(model.parsePracticeCatalog([fixture(), fixture()]), null)
})

test("download once, resume after restart, finish and review a local score without a network", async () => {
  const { storage, kv } = makeStorage(), name = "STUDENT@example.net"
  const initial = storage.openOfflineCbtStorage(kv, name)
  // The sole simulated network delivery happened outside storage.
  const pack = model.parsePracticePack(fixture())
  await initial.acceptDownload(pack)
  await initial.update(pack.id, pack.version, { type: "select", questionId: "q1", choice: 1 })
  await initial.update(pack.id, pack.version, { type: "move", cursor: 1 })
  assert.equal(await storage.hasOfflineCbt(kv, name), true)
  const resumed = storage.openOfflineCbtStorage(kv, name.toLowerCase())
  assert.deepEqual((await resumed.read())[0].progress, { cursor: 1, finished: false, answers: { q1: 1 } })
  await resumed.update(pack.id, pack.version, { type: "select", questionId: "q2", choice: 0 })
  const [finished] = await resumed.update(pack.id, pack.version, { type: "finish" })
  assert.deepEqual(model.practiceScore(finished), { correct: 1, answered: 2, total: 2, percent: 50 })
  assert.equal(finished.progress.finished, true)
  assert.equal(finished.pack.questions[1].explanation, "Half of one hundred centimetres is fifty.")
  const [immutable] = await resumed.update(pack.id, pack.version, { type: "select", questionId: "q2", choice: 3 })
  assert.equal(immutable.progress.answers.q2, 0)
  const [retake] = await resumed.update(pack.id, pack.version, { type: "restart" })
  assert.deepEqual(retake.progress, model.newPracticeProgress())
})

test("instant feedback is hidden until a local answer is saved; retapping cannot improve the score", async () => {
  const { storage, kv } = makeStorage()
  const email = "feedback@example.net"
  const local = storage.openOfflineCbtStorage(kv, email)
  const pack = model.parsePracticePack(fixture())
  const [fresh] = await local.acceptDownload(pack)
  assert.equal(model.practiceFeedback(fresh, "q1"), null)
  const [changed] = await local.update(pack.id, pack.version, { type: "select", questionId: "q1", choice: 0 })
  const expected = { selected: 0, correct: 1, explanation: pack.questions[0].explanation }
  assert.deepEqual(model.practiceFeedback(changed, "q1"), expected)
  assert.equal(model.practiceFeedback(changed, "q2"), null)
  await local.update(pack.id, pack.version, { type: "select", questionId: "q1", choice: 1 })
  await local.update(pack.id, pack.version, { type: "select", questionId: "q2", choice: 3 })
  const reopened = storage.openOfflineCbtStorage(kv, email)
  const [resumed] = await reopened.read()
  assert.deepEqual(model.practiceFeedback(resumed, "q1"), expected)
  assert.deepEqual(model.practiceScore(resumed), { correct: 0, answered: 1, total: 2, percent: 0 })
  const [finished] = await reopened.update(pack.id, pack.version, { type: "finish" })
  assert.equal(model.practiceFeedback(finished, "q2").correct, 3)
  const [retake] = await reopened.update(pack.id, pack.version, { type: "restart" })
  assert.equal(model.practiceFeedback(retake, "q1"), null)
})

test("repeat downloads preserve progress, reject a conflicting revision and cannot downgrade", async () => {
  const { storage, kv } = makeStorage(), local = storage.openOfflineCbtStorage(kv, "one@example.net")
  const pack = model.parsePracticePack(fixture())
  await local.acceptDownload(pack)
  await local.update(pack.id, 1, { type: "select", questionId: "q1", choice: 2 })
  const [duplicate] = await local.acceptDownload(pack)
  assert.equal(duplicate.progress.answers.q1, 2)
  await assert.rejects(local.acceptDownload(fixture({ summary: "Changed without versioning." })), /Conflicting/)
  await assert.rejects(local.acceptDownload(fixture({ version: 2 })), /Finish or restart/)
  await local.update(pack.id, 1, { type: "restart" })
  const [updated] = await local.acceptDownload(fixture({ version: 2 }))
  assert.equal(updated.pack.version, 2)
  assert.equal((await local.acceptDownload(pack))[0].pack.version, 2)
})

test("account isolation and logout revoke a saved practice lease and the pre-login marker", async () => {
  const { storage, kv, keychain } = makeStorage()
  const student = "one@example.net", other = "two@example.net"
  const local = storage.openOfflineCbtStorage(kv, student)
  await local.acceptDownload(fixture())
  await storage.rememberOfflineCbtAccount(student)
  assert.equal(await storage.readOfflineCbtAccount(), student)
  assert.equal(await storage.hasOfflineCbt(kv, other), false)
  await storage.clearOfflineCbt(kv, other)
  assert.equal(await storage.readOfflineCbtAccount(), student)
  await storage.clearOfflineCbt(kv, student)
  assert.equal(keychain.size, 0)
  assert.equal(await storage.readOfflineCbtAccount(), null)
  assert.deepEqual(await local.read(), [])
  await assert.rejects(local.acceptDownload(fixture()), /account changed/)
  assert.equal(await storage.hasOfflineCbt(kv, student), false)
})

function serverFixture(overrides = {}) {
  const data = fixture()
  return { id: data.id, version: data.version, course_code: data.code, title: data.title,
    summary: data.summary, provenance: "independently-authored-offline-practice", question_count: 2,
    questions: data.questions, ...overrides }
}

function fakeServer(payload, error = null) {
  const log = []
  const chain = {
    select: arg => { log.push(["select", arg]); return chain },
    eq: (...args) => { log.push(["eq", ...args]); return chain },
      lte: (field,n) => { assert.equal(field,"question_count");assert.equal(n,60);return chain },
    order: arg => { log.push(["order", arg]); return chain },
    limit: async arg => { log.push(["limit", arg]); return { data: payload, error } },
    maybeSingle: async () => ({ data: payload, error }),
  }
  return { db: { from: arg => { log.push(["from", arg]); return chain } }, log }
}
const who = { userId: "1a3bfc36-4847-42f3-8775-a71711a479e1", email: "one@example.net" }
const owner = { id: "profile", auth_user_id: who.userId }
const api = flag => load("website/lib/unibix/offline-cbt-v12.ts", { "server-only": {} }, { UNIBIX_OFFLINE_CBT_ENABLED: flag }).offlineCbtApi

test("disabled or unowned accounts cannot query the data, and catalogue selects no keys", async () => {
  const offline = fakeServer(null)
  assert.equal((await api("0")(offline.db, who, owner, "offline-cbt-list", {})).status, 503)
  assert.equal((await api("1")(offline.db, who, { ...owner, auth_user_id: "wrong" }, "offline-cbt-list", {})).status, 403)
  assert.deepEqual(offline.log, [])
  const online = fakeServer([serverFixture()])
  const response = await api("1")(online.db, who, owner, "offline-cbt-list", {})
  assert.equal(response.status, 200)
  assert.equal(response.headers.get("cache-control"), "private, no-store")
  assert.equal((await response.json())[0].questions, undefined)
  assert.deepEqual(online.log.slice(0, 4), [
    ["from", "unibix_offline_practice_packs"], ["select", "id,version,course_code,title,summary,question_count"],
    ["eq", "is_published", true], ["eq", "provenance", "independently-authored-offline-practice"],
  ])
})

test("download is practice-only, exact published version; malformed rows fail closed", async () => {
  const fetchPack = api("1"), params = { p_id: "math-starter", p_version: 1 }
  const online = fakeServer(serverFixture())
  const response = await fetchPack(online.db, who, owner, "offline-cbt-download", params)
  assert.equal(response.status, 200)
  assert.equal(model.parsePracticePack(await response.json()).questions[1].answer, 3)
  assert.ok(online.log.some(q => q[0] === "eq" && q[1] === "version" && q[2] === 1))
  assert.ok(online.log.some(q => q[0] === "eq" && q[1] === "is_published" && q[2] === true))
  assert.equal((await fetchPack(fakeServer(null).db, who, owner, "offline-cbt-download", params)).status, 404)
  assert.equal((await fetchPack(fakeServer(serverFixture({ provenance: "official-cbt" })).db, who, owner, "offline-cbt-download", params)).status, 503)
  assert.equal((await fetchPack(fakeServer(serverFixture({ version: 2 })).db, who, owner, "offline-cbt-download", params)).status, 503)
})

test("migration uses only service-role draft practice data; original starter matches app validator", () => {
  const sql = fs.readFileSync(path.join(root, "website/scripts/305_unibix_offline_practice_packs.sql"), "utf8")
  assert.match(sql, /enable row level security/)
  assert.match(sql, /revoke all[^;]+from public, anon, authenticated/)
  assert.match(sql, /\$pack\$::jsonb, false\)/)
  assert.doesNotMatch(sql.replace(/^--[^\n]*$/gm, ""), /(?:from|join|update|into)\s+(?:public\.)?(?:practice_questions|practice_exams|exam_attempts)\b/i)
  const questions = JSON.parse(sql.match(/\$pack\$([\s\S]+?)\$pack\$/)[1])
  assert.ok(model.parsePracticePack(fixture({ questionCount: 12, questions })))
})

const pglitePath = process.env.UNIBIX_PGLITE_PATH || "@electric-sql/pglite"
let available = true
try { require.resolve(pglitePath) } catch { available = false }
test("isolated Postgres verifies migration replay, draft visibility, RLS and restricted table privileges", { skip: !available }, async () => {
  const { PGlite } = require(pglitePath)
  const pg = new PGlite()
  try {
    await pg.exec("create role anon; create role authenticated; create role service_role bypassrls; grant usage on schema public to anon, authenticated, service_role;")
    const sql = fs.readFileSync(path.join(root, "website/scripts/305_unibix_offline_practice_packs.sql"), "utf8")
    await pg.exec(sql)
    await pg.exec(sql)
    const records = await pg.query("select id, is_published, question_count from public.unibix_offline_practice_packs")
    assert.deepEqual(records.rows, [{ id: "campus-number-skills", is_published: false, question_count: 12 }])
    const { rows } = await pg.query("select relrowsecurity from pg_class where oid='public.unibix_offline_practice_packs'::regclass")
    assert.equal(rows[0].relrowsecurity, true)
    await pg.exec("set role service_role")
    assert.deepEqual((await pg.query("select id from public.unibix_offline_practice_packs where is_published = true")).rows, [])
    await pg.exec("update public.unibix_offline_practice_packs set is_published = true where id = 'campus-number-skills'")
    assert.equal((await pg.query("select question_count from public.unibix_offline_practice_packs where is_published = true")).rows[0].question_count, 12)
    for (const role of ["anon", "authenticated"]) {
      await pg.exec(`set role ${role}`)
      await assert.rejects(pg.query("select questions from public.unibix_offline_practice_packs"), /permission denied/)
    }
  } finally { await pg.close() }
})

test("authenticated Android catalogue walks past 80 to pack 355 without returning any questions", async () => {
  const ids = Array.from({ length: 355 }, (_, n) => "course-" + (n + 1).toString().padStart(3,"0"))
  const log = []
  const db = { from: table => {
    let cursor
    log.push(["from",table])
    const chain = {
      select: columns => { log.push(["select",columns]); return chain },
      eq: (...value) => { log.push(["eq",...value]); return chain },
      lte: (field,n) => { assert.equal(field,"question_count");assert.equal(n,60);return chain },
      gt: (field,id) => { assert.equal(field,"id"); cursor=id; return chain },
      or: filter => { log.push(["or",filter]); return chain },
      order: () => chain,
      limit: async max => ({ data: ids.filter(id => !cursor || id>cursor).slice(0,max).map(id => serverFixture({ id })) }),
    }
    return chain
  } }
  const exec = api("1")
  const legacy = await exec(db,who,owner,"offline-cbt-list", {})
  assert.equal(model.parsePracticeCatalog(await legacy.json()).length,80)
  let cursor, visited = []
  do {
    const res = await exec(db,who,owner,"offline-cbt-list",{p_page:1,...(cursor?{p_after:cursor}:{})})
    assert.equal(res.status,200)
    const raw=await res.json()
    assert.ok(raw.rows.every(item=>!Object.hasOwn(item,"questions")&&!Object.hasOwn(item,"answer")))
    const page=model.parsePracticeCataloguePage(raw,cursor)
    assert.ok(page&&!page.legacy)
    cursor=page.nextCursor
    visited.push(...page.rows.map(item=>item.id))
  } while(cursor)
  assert.deepEqual(visited,ids)
  await exec(db,who,owner,"offline-cbt-list",{p_page:1,p_search:"PHY102"})
  assert.ok(log.some(([op,expr])=>op==="or"&&expr.includes("course_code.ilike.%PHY 102%")))
  assert.ok(log.every(([op,field])=>op!=="from"||field==="unibix_offline_practice_packs"))
  assert.ok(log.every(([op,field])=>op!=="select"||field==="id,version,course_code,title,summary,question_count"))
  assert.equal((await exec(db,who,owner,"offline-cbt-list",{p_page:1,p_after:"x%"})).status,400)
  assert.equal((await exec(db,who,owner,"offline-cbt-list",{p_page:1,p_search:"x,y"})).status,400)
  assert.equal((await exec(db,who,{...owner,auth_user_id:"wrong"},"offline-cbt-list",{p_page:1})).status,403)
})

test("new Android clients can browse older servers and reject malformed pagination",()=>{
  const legacy=[{...fixture(),code:"SEN 201"}]
  assert.equal(model.parsePracticeCataloguePage(legacy,undefined,"SEN201").rows.length,1)
  assert.equal(model.parsePracticeCataloguePage(legacy,undefined,"BIO101").rows.length,0)
  assert.equal(model.parsePracticeCataloguePage(legacy,"cursor"),null)
  assert.equal(model.parsePracticeCataloguePage({rows:legacy,nextCursor:"math-starter"}),null)
  assert.equal(model.parsePracticeCataloguePage({rows:legacy,nextCursor:null},"math-starter"),null)
  assert.equal(model.cleanPracticeSearch("  SEN_201,%").trim(),"SEN201")
})

test("the exam download action finds exact course packs beyond the first page", async () => {
  const first = Array.from({ length: 30 }, (_, index) =>
    fixture({ id: "a-" + String(index).padStart(2, "0"), code: "ACC 2030" }))
  const firstCursor = first.at(-1).id
  const second = [fixture({ id: "course-pack-1", code: "ACC 203" }), fixture({ id: "course-pack-2", code: "ACC-203" })]
  const calls = []
  const result = await model.findCoursePracticePacks(async (action, args) => {
    calls.push([action, args])
    return args.p_after ? { rows: second, nextCursor: null } : { rows: first, nextCursor: firstCursor }
  }, "acc203", new AbortController().signal)
  assert.deepEqual(calls, [
    ["offline-cbt-list", { p_page: 1, p_search: "acc203" }],
    ["offline-cbt-list", { p_page: 1, p_search: "acc203", p_after: firstCursor }],
  ])
  assert.deepEqual(result.matches.map(row => row.id), ["course-pack-1", "course-pack-2"])
  assert.equal(result.legacy, false)
})

test("the device can reopen more than eight offline packs without losing progress", async () => {
  const { storage, kv } = makeStorage()
  const account = "offline-capacity@example.net"
  const local = storage.openOfflineCbtStorage(kv, account)
  const pack = model.parsePracticePack(fixture())
  await local.acceptDownload(pack)
  await local.update(pack.id, pack.version, { type: "select", questionId: "q1", choice: 1 })
  for (let index = 0; index < 29; index++) {
    await local.acceptDownload(fixture({ id: "extra-pack-" + index }))
  }
  const saved = await storage.openOfflineCbtStorage(kv, account).read()
  assert.equal(saved.length, 30)
  assert.equal(saved.find(entry => entry.pack.id === pack.id).progress.answers.q1, 1)
})

test("Build 28 accepts 100 practice questions and keeps oversized packs off legacy clients",async()=>{
 const questions=Array.from({length:100},(_,i)=>({...fixture().questions[0],id:"q"+i,prompt:"Practice number "+i+"?"}))
 const server=fakeServer(serverFixture({question_count:100,questions}))
 const params={p_id:"math-starter",p_version:1}
 assert.equal((await api("1")(server.db,who,owner,"offline-cbt-download",params)).status,404)
 const r=await api("1")(server.db,who,owner,"offline-cbt-download",{...params,p_max:100})
 assert.equal(r.status,200)
 assert.equal(model.parsePracticePack(await r.json()).questions.length,100)
 assert.equal(model.parsePracticePack(fixture({questionCount:101,questions:[...questions,{...questions[0],id:"q101"}]})),null)
})
