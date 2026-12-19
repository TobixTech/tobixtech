const { test } = require("node:test")
const assert = require("node:assert/strict")
const { chooseLaunchNotifications } = require("../src/push/launch-permission.ts")
const undecided = { granted: false, canAskAgain: true, status: "undetermined" }
const allowed = { granted: true, canAskAgain: true, status: "granted" }
const denied = { granted: false, canAskAgain: true, status: "denied" }

function fixture({ before=undecided, answer=allowed, active=()=>true, initial=null }={}) {
  let remembered=initial
  const calls=[]
  const io={
    read: async()=>remembered,
    write: async value=>{remembered=value;calls.push(value)},
    isActive:active,
    prepareChannel:async()=>calls.push("channel"),
    getPermission:async()=>before,
    requestPermission:async()=>{calls.push("request");return answer},
  }
  return {run:(enable=true)=>chooseLaunchNotifications(io,enable),calls}
}
test("fresh startup creates the channel, asks once and records explicit Allow",async()=>{
  const f=fixture()
  assert.equal(await f.run(),true)
  assert.equal(await f.run(),false)
  assert.deepEqual(f.calls,["asked","channel","request","accepted"])
})
for(const [action,answer] of [["denies",denied],["dismisses",undecided]]){
  test("a student who "+action+" never gets another startup prompt",async()=>{
    const f=fixture({answer})
    assert.equal(await f.run(),false)
    assert.equal(await f.run(),false)
    assert.deepEqual(f.calls,["asked","channel","request"])
  })
}
test("Not now never requests the OS permission, even when Android previously allowed it",async()=>{
  const f=fixture({before:allowed})
  assert.equal(await f.run(false),false)
  assert.equal(await f.run(true),false)
  assert.deepEqual(f.calls,["asked"])
})
test("an explicit Enable on Android with existing OS permission can opt in without a redundant dialog",async()=>{
  const f=fixture({before:allowed})
  assert.equal(await f.run(),true)
  assert.deepEqual(f.calls,["asked","channel","accepted"])
})
test("does not overwrite an existing decision or repeat a blocked prompt",async()=>{
  const existing=fixture({initial:"asked"})
  assert.equal(await existing.run(),false)
  assert.deepEqual(existing.calls,[])
  const blocked=fixture({before:{...denied,canAskAgain:false}})
  assert.equal(await blocked.run(),false)
  assert.deepEqual(blocked.calls,["asked"])
})
test("Expo can report denied and askable before the first OS prompt",async()=>{
  const f=fixture({before:denied})
  assert.equal(await f.run(),true)
  assert.equal(await f.run(),false)
  assert.deepEqual(f.calls,["asked","channel","request","accepted"])
})
test("never opens an Android dialog when an explicit choice happens as the app backgrounds",async()=>{
  const f=fixture({active:()=>false})
  assert.equal(await f.run(),false)
  assert.deepEqual(f.calls,["asked"])
})
