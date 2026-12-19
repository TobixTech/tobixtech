import test from "node:test"
import assert from "node:assert/strict"
import { pushHandlers } from "./handlers.ts"
import { exchangePush } from "./delivery.ts"

const origin = "https://tobixfuoye.com.ng"
const actor = "3ed2b315-7b8d-474f-a95f-873d5186c5a6"
const id = "8cc17acd-3d7e-4cee-a3cd-c23346463ddb"
const token = "ExpoPushToken[FakeOnly_Test123]"
const request = (data,headerOrigin=origin) => new Request(origin,{
  method:"POST",headers:{"Content-Type":"application/json",Origin:headerOrigin},body:JSON.stringify(data),
})
const registration = {token,platform:"android",audience:"general"}
function fixture(options = {}) {
  const calls = []
  const store = {
    async register(...args) { calls.push(["register",...args]); return "ok" },
    async preview(...args) { calls.push(["preview",...args]); return {id,eligibleCount:4} },
    async launch(...args) { calls.push(["launch",...args]); return {status:"queued",count:4} },
  }
  return {
    api:pushHandlers({store,appOrigin:origin,verifiedInstallKey:async () => "a".repeat(64),authorize:async () => actor,...options}),
    calls,
  }
}

test("registration defaults off and otherwise requires first-party verified proof",async () => {
  let f = fixture()
  assert.equal((await f.api.register(request(registration))).status,503)
  assert.equal(f.calls.length,0)
  f = fixture({registrationEnabled:true,verifiedInstallKey:async () => null})
  assert.equal((await f.api.register(request(registration))).status,401)
  assert.equal(f.calls.length,0)
})

test("registration only accepts supported tokens, platform and audience",async () => {
  const f = fixture({registrationEnabled:true})
  for (const bad of [{audience:"secret"},{token:"ExpoPushToken[abc\ndefgh]"},{token:"\t"},{platform:"web"}]) {
    assert.equal((await f.api.register(request({...registration,...bad}))).status,400)
  }
  assert.deepEqual(await (await f.api.register(request(registration))).json(),{registered:true})
  assert.deepEqual(f.calls.map(entry=>entry[0]),["register"])
})

test("admin requires no cross-origin action and an authorized session",async () => {
  const f = fixture({authorize:async () => null})
  const draft = {action:"preview",title:"Exam update",body:"CBT practice is ready.",route:"cbt"}
  assert.equal((await f.api.admin(request(draft,"https://bad.example"))).status,403)
  assert.equal((await f.api.admin(request(draft))).status,403)
  assert.equal(f.calls.length,0)
})

test("launch defaults off and checks explicit confirmation against a preview",async () => {
  const launch = {action:"launch",confirm:true,previewId:id,eligibleCount:4}
  assert.equal((await fixture().api.admin(request(launch))).status,503)
  const f = fixture({launchEnabled:true})
  const draft = {action:"preview",title:"Exam update",body:"CBT practice is ready.",route:"cbt"}
  assert.equal((await f.api.admin(request({...draft,route:"https://arbitrary.example"}))).status,400)
  assert.deepEqual(await (await f.api.admin(request(draft))).json(),{id,eligibleCount:4})
  assert.equal((await f.api.admin(request({...launch,confirm:false}))).status,400)
  const sent = await f.api.admin(request(launch))
  assert.equal(sent.status,202)
  assert.deepEqual(await sent.json(),{queued:true,count:4})
  assert.deepEqual(f.calls.at(-1),["launch",actor,id,4])
})

test("provider exchange handles tickets and unclear attempts without a real send",async () => {
  const record = {token,title:"Test",body:"Mock only.",route:"guide"}
  const attempts = await exchangePush([record,record],async req => {
    assert.equal(req.url,"https://exp.host/--/api/v2/push/send")
    const data = await req.json()
    assert.deepEqual(data[0],{to:token,title:"Test",body:"Mock only.",channelId:"tobix-announcements",data:{route:"guide"}})
    return Response.json({data:[{status:"ok",id:"ticket-sample"},{status:"error",details:{error:"DeviceNotRegistered"}}]})
  })
  assert.deepEqual(attempts,[{state:"accepted",ticket:"ticket-sample"},{state:"invalid"}])
  assert.deepEqual(await exchangePush([record],async () => {throw new Error("mock timeout")}),[{state:"unknown"}])
})
