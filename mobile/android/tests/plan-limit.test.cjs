const assert=require("node:assert/strict")
const {test}=require("node:test")
const {limitPresentation}=require("../src/account/limit-model.ts")
test("basic blocked by actual server allowance can explore Plus",()=>{
 assert.equal(limitPresentation("cbt",{level:"Basic",sales:true,sets:0}).cta,"Explore UniBix Plus")
 assert.equal(limitPresentation("ai",{level:"Basic",sales:true,ai:0}).cta,"Explore UniBix Plus")
})
test("Plus, trial and preview accounts already have higher allowance: no misleading upsell",()=>{
 for(const level of ["Preview","Plus","Trial"]){
  const a={level,sales:level!=="Preview",ai:0,sets:0}
  assert.equal(limitPresentation("ai",a).cta,undefined)
  assert.match(limitPresentation("cbt",a).description,/midnight WAT/)
 }
 assert.equal(limitPresentation("ai",{level:"Basic",sales:false,ai:0}).cta,undefined)
})
test("unknown balances and temporary request limits do not sell upgrades",()=>{
 assert.equal(limitPresentation("ai",{level:"Basic",sales:true,ai:1}).cta,undefined)
 assert.equal(limitPresentation("cbt",null).cta,undefined)
 assert.match(limitPresentation("ai",null,true).description,/Refresh/)
})
test("online preview always preserves free offline reading",()=>{
 const basic=limitPresentation("study",{level:"Basic",sales:true,chapters:2},true)
 assert.equal(basic.cta,"Explore UniBix Plus");assert.match(basic.description,/free for offline/)
 const plus=limitPresentation("study",{level:"Plus",sales:true,chapters:null},true)
 assert.equal(plus.cta,undefined);assert.match(plus.description,/free for offline/)
})
