import test from "node:test"
import assert from "node:assert/strict"
import {aiReplyAllowed,aiReplyRollout} from "./ai-reply-rollout.mjs"
const flags={UNIBIX_AI_REPLY_JOBS_ENABLED:"1",UNIBIX_TOBIX_AI_ENABLED:"1"}
const pilot="aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa"
const other="bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb"
const gate=(scope,owner)=>aiReplyRollout({...flags,UNIBIX_AI_REPLY_SCOPE:scope,UNIBIX_AI_REPLY_PILOT_UID:owner})
test("off, ambiguous public and malformed pilot fail closed",()=>{
  for(const [scope,owner] of [[undefined,undefined],["off",pilot],["PUBLIC"],["public",pilot],["pilot"],["pilot",pilot+" "],["pilot","owner@example.invalid"],["pilot",pilot+","+other]]) {
    assert.equal(gate(scope,owner),null)
  }
  assert.equal(aiReplyRollout({UNIBIX_AI_REPLY_SCOPE:"public"}),null)
})
test("pilot permits only the exact configured and verified UUID",()=>{
  const rollout=gate("pilot",pilot)
  assert.deepEqual(rollout,{scopedOwner:pilot})
  assert.equal(aiReplyAllowed(rollout,pilot),true)
  assert.equal(aiReplyAllowed(rollout,other),false)
  assert.equal(aiReplyAllowed(rollout,undefined),false)
})
test("public activation is explicitly distinguished from off",()=>{
  const rollout=gate("public")
  assert.deepEqual(rollout,{scopedOwner:null})
  assert.equal(aiReplyAllowed(rollout,other),true)
  assert.equal(aiReplyAllowed(rollout,"email@example.invalid"),false)
})
