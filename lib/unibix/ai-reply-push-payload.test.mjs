import test from "node:test"
import assert from "node:assert/strict"
import {aiReplyPushPayload} from "./ai-reply-push-payload.mjs"
const token="d".repeat(64)
const id="12345678-1234-4abc-9234-123456789abc"

test("only the addressed device gets generic lock-screen text",()=>{
  const body=aiReplyPushPayload(token,id,true)
  assert.deepEqual(body,{
    validate_only:true,
    message:{token,notification:{title:"TobixAI",body:"Your reply is ready."},data:{route:"tobix-ai",requestId:id},
      android:{ttl:"90s",priority:"HIGH",notification:{channel_id:"unibix-tobix-ai-replies",tag:"tobix-ai-"+id}}}
  })
})
test("invalid recipients and destinations fail closed",()=>{
  for(const bad of [null,"",4,"token short","b".repeat(513),{}]) assert.equal(aiReplyPushPayload(bad,id),null)
  for(const bad of [null,"https://example.com",{},id.toUpperCase(),id.replace("4abc","8abc")]) assert.equal(aiReplyPushPayload(token,bad),null)
})
