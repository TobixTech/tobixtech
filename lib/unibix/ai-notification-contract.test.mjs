import test from "node:test"
import assert from "node:assert/strict"
import {parseNotificationCredential,parseNotificationProvision,parseNotificationAccess} from "./ai-notification-contract.mjs"
import {parseAiReply} from "./ai-reply-contract.mjs"
import {aiReplyPushPayload} from "./ai-reply-push-payload.mjs"
const deviceId="12345678-1234-4abc-9234-123456789abc",requestId="12345678-1234-4abc-9234-123456789def",parentRequestId=deviceId
const installationId="a".repeat(16),token="d".repeat(64),secret="e".repeat(64)
test("separate credential namespace and explicit permission",()=>{
 const cap={action:"ai-reply-notification-provision",installationId,protocol:2,preview:true,quickReply:true,revision:1}
 assert.deepEqual(parseNotificationCredential("UniBix-Notification "+deviceId+"."+secret),{deviceId,secret})
 assert.equal(parseNotificationCredential("Bearer "+deviceId+"."+secret),null)
 assert.equal(parseNotificationCredential("UniBix-Notification "+deviceId+"."+secret+" "),null)
 assert.equal(parseNotificationProvision({...cap,preview:false}),null)
 assert.equal(parseNotificationProvision({...cap,protocol:1}),null)
 assert.equal(parseNotificationProvision({...cap,revision:0}),null)
 assert.equal(parseNotificationProvision({...cap,secret}),null)
 assert.equal(parseNotificationProvision({...cap,preview:false,quickReply:false}).preview,false)
})
test("quick reply accepts bounded text, no replacement context or identity",()=>{
 const quick={action:"quick-reply",requestId,parentRequestId,installationId,message:" follow up "}
 assert.equal(parseNotificationAccess(quick,parseAiReply).message,"follow up")
 for(const bad of [{...quick,history:[]},{...quick,ownerUid:deviceId},{...quick,parentRequestId:requestId},{...quick,message:"x".repeat(901)}])
  assert.equal(parseNotificationAccess(bad,parseAiReply),null)
})
test("legacy generic and protocol-2 data-only delivery are distinct",()=>{
 const v1=aiReplyPushPayload(token,requestId,true),v2=aiReplyPushPayload(token,requestId,true,true)
 assert.deepEqual(v1.message.notification,{title:"TobixAI",body:"Your reply is ready."})
 assert.equal(v1.message.android.notification.channel_id,"unibix-tobix-ai-replies")
 assert.deepEqual(v2,{validate_only:true,message:{token,data:{protocol:"2",route:"tobix-ai",requestId},android:{ttl:"90s",priority:"HIGH"}}})
})
