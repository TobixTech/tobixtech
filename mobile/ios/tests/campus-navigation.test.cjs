const test=require("node:test")
const assert=require("node:assert/strict")
const {campusTabs,campusSections,campusBack,tabForView,tabOffset}=require("../src/campus/navigation.ts")
test("five main destinations retain the active campus tab on child screens",()=>{
 assert.deepEqual(campusTabs,["home","cbt","study","campus","profile"])
 for(const section of campusSections){
  const learning=section==="offline-cbt"||section==="cbt-history"
  const help=section==="app-support"
  assert.equal(tabForView(section),learning?"cbt":help?"profile":"campus")
  assert.equal(campusBack(section),learning?"cbt":help?"profile":section==="housing-payments"||section==="housing-report"?"housing":"campus")
  assert.equal(tabOffset(section,350),learning?70:help?280:210)
 }
 for(const tab of campusTabs)assert.equal(tabForView(tab),tab)
 assert.equal(campusBack("cbt"),"home")
 assert.equal(campusBack("home"),null)
 assert.equal(tabOffset("profile",350),280)
 assert.equal(tabOffset("profile",NaN),0)
})
