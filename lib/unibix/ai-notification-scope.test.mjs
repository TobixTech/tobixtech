import test from "node:test"
import assert from "node:assert/strict"
import {aiNotificationAllowed,aiNotificationScope} from "./ai-notification-scope.mjs"
const one="aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",two="bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb"
const flags={UNIBIX_AI_NOTIFICATION_SCHEMA_READY:"1",UNIBIX_AI_NOTIFICATION_PREVIEW_ENABLED:"1"}
const make=(mode,pilot,base={scopedOwner:null})=>aiNotificationScope({...flags,UNIBIX_AI_NOTIFICATION_SCOPE:mode,UNIBIX_AI_NOTIFICATION_PILOT_UID:pilot},base)
test("v2 explicit scope fails closed, without modifying base rollout",()=>{
 assert.equal(make(undefined,undefined),null)
 assert.equal(make("off",one),null)
 assert.equal(make("PILOT",one),null)
 assert.equal(make("pilot",undefined),null)
 assert.equal(make("pilot","bad"),null)
 assert.equal(make("pilot",one+" "+two),null)
 assert.equal(make("public",one),null)
 assert.equal(make("public",undefined,null),null)
 assert.equal(aiNotificationScope({UNIBIX_AI_NOTIFICATION_SCOPE:"public"},{scopedOwner:null}),null)
})
test("one verified tester, and v2 never widens v1",()=>{
 const pilot=make("pilot",one)
 assert.deepEqual(pilot,{owner:one,tag:"pilot:"+one})
 assert.equal(aiNotificationAllowed(pilot,one),true)
 assert.equal(aiNotificationAllowed(pilot,two),false)
 assert.equal(make("pilot",one,{scopedOwner:two}),null)
 assert.deepEqual(make("public"),{owner:null,tag:"public"})
 assert.deepEqual(make("public",undefined,{scopedOwner:two}),{owner:two,tag:"public"})
 assert.equal(aiNotificationAllowed(make("public"),"anonymous"),false)
})
