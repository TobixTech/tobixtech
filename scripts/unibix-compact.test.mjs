import {paperRevision,compactSave} from "../lib/unibix/compact-attempt.ts"
import test from "node:test"
import assert from "node:assert/strict"
test("only an unchanged paper can use compact acknowledgements",()=>{
 const questions=Array.from({length:100},(_,i)=>({id:"q"+i,text:"Sample question "+i,options:["a","b","c","d"].map(id=>({id,text:"Choice "+id}))}))
 const paper={id:"sample",questions,answers:{q1:"a"}}
 const revision=paperRevision(questions)
 assert.equal(compactSave(paper,undefined),paper)
 assert.throws(()=>compactSave({...paper,questions:[...questions].reverse()},revision))
 const receipt=compactSave(paper,revision)
 assert.deepEqual(receipt,{id:"sample",revision,answers:paper.answers,compact:true})
 console.log("Fixture response bytes",JSON.stringify(paper).length,JSON.stringify(receipt).length)
})
