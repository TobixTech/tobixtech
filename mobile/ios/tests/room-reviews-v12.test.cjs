const { readFileSync } = require("node:fs")
const assert = require("node:assert/strict")
const { test } = require("node:test")
const ts = require("typescript")
const vm = require("node:vm")

const student = "11111111-1111-4111-8111-111111111111"
const other = "22222222-2222-4222-8222-222222222222"
const admin = "33333333-3333-4333-8333-333333333333"
const listing = "44444444-4444-4444-8444-444444444444"
const agreement = "55555555-5555-4555-8555-555555555555"
const entry = "66666666-6666-4666-8666-666666666666"
const now = "2026-12-08T14:30:00+00:00"
const reviewsOn = { UNIBIX_ROOM_REVIEWS_ENABLED: "1" }
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const body = "The room was quiet and had bright windows."
function load(path, modules = {}, env = reviewsOn) {
  const exports = {}
  const where = { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }
  const { outputText } = ts.transpileModule(readFileSync(path, "utf8"), { compilerOptions: where })
  vm.runInNewContext(outputText, {
    exports, require(name) {
      if (name === "server-only") return {}
      if (name === "./identity" || name === "@/lib/unibix/identity") return { uidPattern: uuid }
      if (Object.hasOwn(modules, name)) return modules[name]
      throw new Error("Unexpected import: " + name)
    },
    Response, Request, URL, Date, process: { env },
  })
  return exports
}
const apiFile = "website/lib/unibix/room-reviews-v12.ts"
const routeFile = "website/app/api/admin/unibix/room-reviews/route.ts"
function mobile(db, featureOn = true) {
  const { roomReviewsApi } = load(apiFile, undefined, featureOn ? reviewsOn : {})
  return (action, payload, own = student) => roomReviewsApi(db, { userId: student, email: "private@private.invalid" }, { auth_user_id: own }, action, payload)
}
test("review actions require the verified owner; rollout off and injected ownership never touch the DB", async () => {
  const db = { rpc: () => assert.fail("should not query") }
  const act = mobile(db)
  assert.equal((await act("room-reviews-list", {p_listing:listing}, other)).status, 403)
  assert.equal((await mobile(db, false)("room-reviews-list", {p_listing:listing})).status, 503)
  assert.equal((await act("room-reviews-list", {p_listing:listing,p_owner:other})).status, 400)
  assert.equal((await act("room-reviews-list", {p_listing:listing,p_offset:99999})).status, 400)
  assert.equal((await act("room-review-submit", {p_listing:listing,p_rating:5,p_body:body})).status, 400)
  assert.equal((await act("room-review-submit", {p_listing:listing,p_rating:6,p_body:body,p_confirm:true})).status, 400)
  for (const t of ["Call me at +234 800 000 2222", "Email name@example.com", "https://example.com review", "<b>Extra text</b>"]) {
    assert.equal((await act("room-review-submit", {p_listing:listing,p_rating:4,p_body:t,p_confirm:true})).status, 400)
  }
})

test("submitting one review is an explicit pending request scoped to verified identity, never immediate publication", async () => {
  const calls = []
  let answer = "pending"
  const db = {rpc: async (...args) => {calls.push(args); return {data:answer}}}
  const act = mobile(db)
  const payload = {p_listing:listing,p_rating:4,p_body:"  " + body,p_confirm:true}
  let r = await act("room-review-submit",payload)
  assert.equal(r.status, 201)
  assert.deepEqual(await r.json(),{state:"pending"})
  assert.equal(calls[0][0], "unibix_submit_room_review")
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0][1])),{p_owner:student,p_listing:listing,p_rating:4,p_body:body})
  answer = "ineligible"; assert.equal((await act("room-review-submit",payload)).status, 403)
  answer = "already-submitted"; assert.equal((await act("room-review-submit",payload)).status, 409)
})

test("listing DTO whitelists public fields; no booking details, author identity or staff metadata", async () => {
  const act = mobile({rpc: async () => ({
    data:{items:[{id:entry,rating:4,body,publishedAt:now,state:"approved",email:"never-send",owner_uid:other,agreement_id:agreement}],
      summary:{count:1,average:4}, eligible:false, mine:null, nextOffset:null, audit:"never-send"},
  })})
  const r = await act("room-reviews-list", {p_listing:listing})
  assert.equal(r.status, 200)
  assert.equal(r.headers.get("cache-control"), "private, no-store")
  const value = await r.json()
  assert.deepEqual(value.items, [{id:entry,rating:4,body,publishedAt:now}])
  assert(!JSON.stringify(value).includes(agreement))
  assert(!JSON.stringify(value).includes(other))
})

test("admin moderation rejects cross-origin, forged user metadata, unconfirmed actions and PII before RPC", async () => {
  let auth = {id:student,email_confirmed_at:now,app_metadata:{},user_metadata:{is_admin:true}}
  let text = body
  const invokes = []
  const db = {
    rpc: async (...args) => { calls++; invokes.push(args); return {data:"approved"} },
    from: () => { const z = {select:()=>z,eq:()=>z,maybeSingle:async()=>({data:{id:entry,body:text}})}; return z },
  }
  let calls = 0
  const { POST } = load(routeFile, {
    "@/lib/supabase/server":{createClient:async()=>({auth:{getUser:async()=>({data:{user:auth}})}})},
    "@/lib/supabase/service":{createServiceClient:()=>db},
    "@/lib/admin-role":{hasTrustedAdminRole:u=>u.app_metadata?.is_admin===true},
    "@/lib/unibix/room-reviews-v12":load(apiFile),
  })
  const origin = "https://tobixfuoye.com.ng"
  const act = (value, from = origin) => POST(new Request(origin+"/api/admin/unibix/room-reviews", {
    method:"POST",headers:{origin:from},body:JSON.stringify(value),
  }))
  const changes = {action:"moderate",id:entry,decision:"approve",confirm:true}
  assert.equal((await act(changes)).status,403)
  auth = {id:admin,email_confirmed_at:now,app_metadata:{is_admin:true}}
  assert.equal((await act(changes,"https://other.invalid")).status,403)
  assert.equal((await act({...changes,confirm:false})).status,400)
  assert.equal((await act({...changes,p_admin:other})).status,400)
  text = "Contact me at name@example.com."
  assert.equal((await act(changes)).status,409)
  assert.equal(calls,0)
  text = body
  assert.equal((await act(changes)).status,200)
  assert.equal(calls,1)
  assert.equal(invokes[0][0],"unibix_moderate_room_review")
  assert.equal(invokes[0][1].p_admin,admin)
})

const pgPath = process.env.UNIBIX_PGLITE_PATH || "@electric-sql/pglite"
let pgAvailable = true
try { require.resolve(pgPath) } catch { pgAvailable = false }
test("SQL: verified payments only; pending/rejected/hidden reviews stay private; approved excludes refunds", {skip:!pgAvailable}, async () => {
  const { PGlite } = require(pgPath)
  const p = new PGlite()
  const q = async (sql,args) => (await p.query(sql,args)).rows
  const add = async (owner,s = "The room was bright with a quiet entry.") => (await q(
    "select public.unibix_submit_room_review($1,$2,$3,$4) state",[owner,listing,4,s]))[0].state
  const list = async (owner) => (await q("select public.unibix_room_reviews_list($1,$2,0) page",[owner,listing]))[0].page
  try {
    await p.exec(`create schema auth; create role anon; create role authenticated; create role service_role bypassrls;
      grant usage on schema public to anon,authenticated,service_role;
      create table auth.users(id uuid primary key);
      create table public.accommodations(id uuid primary key,is_available boolean,name text);
      create table public.agreement_codes(id uuid primary key, auth_user_id uuid, accommodation_id uuid,
        is_verified boolean, payment_status text);
      create table public.booking_payments(agreement_code_id uuid,currency text,amount numeric,status text,verified_at timestamptz,paid_at timestamptz);
      grant select on public.accommodations,public.agreement_codes,public.booking_payments to service_role;
      insert into auth.users values ('${student}'),('${other}'),('${admin}');
      insert into public.accommodations values ('${listing}',true,'Listing');
      insert into public.agreement_codes values ('${agreement}','${student}','${listing}',true,'paid');`)
    await p.exec(readFileSync("website/scripts/309_unibix_room_reviews.sql","utf8"))
    for (const role of ["anon","authenticated"]) {
      await p.exec("set role "+role)
      await assert.rejects(()=>list(student),/permission denied/)
      await assert.rejects(()=>add(student),/permission denied/)
      await assert.rejects(()=>q("select * from public.unibix_room_reviews"),/permission denied/)
      await assert.rejects(()=>q("select public.unibix_moderate_room_review($1,$2,'approve')",[entry,student]),/permission denied/)
    }
    await p.exec("set role service_role")
    assert.equal(await add(student),"ineligible")
    assert.equal((await list(student)).eligible,false)
    await p.exec("reset role")
    await q("insert into public.booking_payments values($1,'NGN',50000,'pending',null,null)",[agreement])
    await p.exec("set role service_role")
    assert.equal(await add(student),"ineligible")
    await p.exec("reset role")
    await q("update public.booking_payments set status='paid',paid_at=now() where agreement_code_id=$1",[agreement])
    await p.exec("set role service_role")
    assert.equal(await add(other),"ineligible")
    assert.equal((await list(student)).eligible,true)
    assert.equal(await add(student),"pending")
    assert.equal(await add(student),"already-submitted")
    assert.equal((await list(student)).mine.state,"pending")
    assert.deepEqual((await list(other)).items,[])
    assert.equal((await list(other)).mine,null)
    assert.deepEqual((await list(other)).summary,{count:0,average:0})
    const id = (await q("select id from public.unibix_room_reviews where owner_uid=$1",[student]))[0].id
    const moderate = async (decision) => (await q("select public.unibix_moderate_room_review($1,$2,$3) state",[id,admin,decision]))[0].state
    assert.equal(await moderate("approve"),"approved")
    const publicPage = await list(other)
    assert.equal(publicPage.summary.average,4)
    assert.equal(publicPage.summary.count,1)
    assert.deepEqual(Object.keys(publicPage.items[0]).sort(), ["id","body","rating","publishedAt"].sort())
    await p.exec("reset role")
    await q("update public.agreement_codes set payment_status='refunded' where id=$1",[agreement])
    await p.exec("set role service_role")
    assert.deepEqual((await list(other)).items,[])
    assert.equal(await moderate("hide"),"hidden")
    assert.equal(await moderate("approve"),"stale")
    assert.equal((await list(student)).mine.state,"hidden")
    await p.exec("reset role")
    const otherAgreement = "77777777-7777-4777-8777-777777777777"
    await q("insert into public.agreement_codes values($1,$2,$3,true,'paid')",[otherAgreement,other,listing])
    await q("insert into public.booking_payments values($1,'NGN',25000,'paid',now(),null)",[otherAgreement])
    await p.exec("set role service_role")
    assert.equal(await add(other),"pending")
    const rejectedId = (await q("select id from public.unibix_room_reviews where owner_uid=$1",[other]))[0].id
    assert.equal((await q("select public.unibix_moderate_room_review($1,$2,'reject') state",[rejectedId,admin]))[0].state,"rejected")
    assert.equal((await list(other)).mine.state,"rejected")
    assert.deepEqual((await list(student)).items,[])
  } finally { await p.close() }
})

test("native validates review payloads before use", () => {
  const n = load("src/room-reviews/model.ts")
  assert.equal(n.cleanRoomReview(" " + body + " "),body)
  assert.equal(n.cleanRoomReview("Please phone +000 555 012345."),null)
  assert.equal(n.parseRoomReviews({items:[],summary:{count:1,average:15}}),null)
  const v = n.parseRoomReviews({items:[{id:entry,body,rating:1,publishedAt:now,owner_id:student}],summary:{count:1,average:1},mine:null})
  assert.equal(v.items[0].rating,1)
  assert(!JSON.stringify(v).includes(student))
})
