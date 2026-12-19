import {test} from "node:test"
import assert from "node:assert/strict"
import {DAY,parseFeed,decideUpdate,approvedEndpoint,reminderDue} from "./policy.ts"
const pkg="com.tobixtech.unibix.test"
const t=Date.parse("2026-12-01T12:00:00Z")
const base={build:4,version:"0.4.0",releasedAt:new Date(t).toISOString(),requiredAt:new Date(t+5*DAY).toISOString(),fullyAvailable:true,url:"https://tobixfuoye.com.ng/unibix/download/test/unibix-0.4.0.apk",notes:"What's new"}
const read=(release,p= pkg)=>parseFeed({schema:1,packageId:p,release},p,t)
test("empty feed, future date, same and newer installed codes never prompt",()=>{
  assert.equal(decideUpdate(read(null),1,t),null)
  assert.equal(decideUpdate(read(base),3,t-1),null)
  assert.equal(decideUpdate(read(base),4,t+10*DAY),null)
  assert.equal(decideUpdate(read(base),5,t+10*DAY),null)
  assert.equal(decideUpdate(read(base),0,t+10*DAY),null)
})
test("starts optional and becomes mandatory only at the approved deadline",()=>{
  const r=read(base)
  assert.equal(decideUpdate(r,3,t).message,"A new version of Unibix is available.")
  assert.equal(decideUpdate(r,3,t+DAY).message,"Your app is 1 day out of date.")
  assert.equal(decideUpdate(r,3,t+5*DAY-1).mandatory,false)
  assert.equal(decideUpdate(r,3,t+5*DAY).mandatory,true)
  assert.equal(decideUpdate(r,3,t+5*DAY).days,5)
  assert.equal(decideUpdate(read({...base,requiredAt:null}),3,t+50*DAY).mandatory,false)
})
test("partial rollout never interrupts, and deadlines require full rollout and three days",()=>{
  assert.equal(decideUpdate(read({...base,fullyAvailable:false,requiredAt:null}),3,t+5*DAY),null)
  assert.throws(()=>read({...base,fullyAvailable:false}))
  assert.throws(()=>read({...base,requiredAt:new Date(t+2*DAY).toISOString()}))
  assert.throws(()=>read({...base,releasedAt:"2026-02-31T00:00:00Z"}))
})
test("trusts only channel-specific first-party feed and installer",()=>{
  const official="com.tobixtech.unibix"
  assert.equal(approvedEndpoint("https://tobixfuoye.com.ng/api/unibix/releases/"+pkg,pkg),"https://tobixfuoye.com.ng/api/unibix/releases/"+pkg)
  for(const url of ["https://tobixfuoye.com.ng.evil.example/unibix/download/test/a.apk",
    "https://tobixfuoye.com.ng/unibix/download/official/a.apk","javascript:alert(1)","http://tobixfuoye.com.ng/unibix/download/test/a.apk",
    "https://tobixfuoye.com.ng/unibix/download/test/a.apk?x=1",
    "https://play.google.com/store/apps/details?id="+official]) assert.throws(()=>read({...base,url}))
  assert.equal(read({...base,url:"https://play.google.com/store/apps/details?id="+official},official).packageId,official)
  assert.equal(approvedEndpoint("https://tobixfuoye.com.ng/api/unibix/releases/"+official,pkg),null)
  assert.throws(()=>parseFeed({schema:1,release:base,packageId:official},pkg,t))
})
test("Later waits at least one day but a newer release can prompt",()=>{
  assert.equal(reminderDue(null,4,t),true)
  assert.equal(reminderDue("4:"+t,4,t+DAY-1),false)
  assert.equal(reminderDue("4:"+t,4,t+DAY),true)
  assert.equal(reminderDue("4:"+t,5,t),true)
})
