import { test } from "node:test"
import assert from "node:assert/strict"
import { withoutPending } from "./pending-answer.ts"
import { cbtEventFromPush, parseCbtNoticeDestination } from "./push-destination.ts"

const event="90909090-aaaa-bbbb-cccc-000000000000"
test("a mismatched acknowledgement never removes a pending CBT choice",()=>{
  const pending=Object.freeze({q1:"a",q2:"b"})
  assert.equal(withoutPending(pending,"q1","d"),pending)
  assert.equal(withoutPending(pending,"toString","a"),pending)
  assert.deepEqual(withoutPending(pending,"q2","b"),{q1:"a"})
  assert.deepEqual(pending,{q1:"a",q2:"b"})
})
test("only an opaque CBT event on a usable push route is accepted",()=>{
  assert.equal(cbtEventFromPush({route:"cbt",cbtEvent:event}),event)
  for(const value of [{route:"cbt"},{route:"settings",cbtEvent:event},{route:"cbt",cbtEvent:"https://fake.invalid"},{route:"cbt",cbtEvent:[event]}])assert.equal(cbtEventFromPush(value),undefined)
})
test("set destination is an internal validated set and result scores reject malformed payloads",()=>{
  assert.deepEqual(parseCbtNoticeDestination({kind:"set",examId:event,title:"GST 101",code:"GST101",untrusted:"drop"}),
    {kind:"set",examId:event,title:"GST 101",code:"GST101"})
  assert.deepEqual(parseCbtNoticeDestination({kind:"result",title:"GST 101",code:"GST101",correct:3,total:4,token:"drop"}),
    {kind:"result",title:"GST 101",code:"GST101",correct:3,total:4})
  for(const value of [{kind:"result",title:"GST 101",code:"GST101",correct:5,total:4},{kind:"result",title:"GST 101",code:"GST101",correct:0,total:201},{kind:"result",title:"GST 101",code:"GST101",correct:"3",total:4},{kind:"set",examId:"//evil",title:"GST",code:"GST"},{kind:"catalogue"}])assert.equal(parseCbtNoticeDestination(value),null)
})
