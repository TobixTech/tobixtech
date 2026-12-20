import test from "node:test"
import assert from "node:assert/strict"
import {parseActiveAttempt,parseSave} from "./contract.ts"
const q={id:"q1",text:"Question",options:[{id:"a",text:"A"},{id:"b",text:"B"}]}
const state={id:"test",examId:"exam",deadlineMs:90000,serverNowMs:40000,answers:{},revision:"a".repeat(64)}
const paper=parseActiveAttempt({...state,questions:[q]})
const receipt={...state,compact:true,answers:{q1:"a"}}
test("compact saves require the same attempt, deadline, paper and choices",()=>{
 assert.deepEqual(parseSave(receipt,paper).questions,[q])
 assert.equal(parseSave(receipt,paper).answers.q1,"a")
 for(const delta of [{id:"other"},{examId:"other"},{revision:"b".repeat(64)},{deadlineMs:95000},{answers:{q1:"c"}},{answers:{other:"a"}},{questions:[q]},{review:[]}])
   assert.equal(parseSave({...receipt,...delta},paper),null)
 assert.ok(parseSave({...state,questions:[q]},paper))
})
