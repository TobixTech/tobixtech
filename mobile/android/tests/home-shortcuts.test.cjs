const test=require("node:test")
const assert=require("node:assert/strict")
const {homeShortcutIds}=require("../src/campus/home-shortcuts.ts")
const all={ai:true,history:true,offline:true,talk:true,news:true,partners:true,housing:true,roommates:true,rentals:true,weekly:true,market:true,anonymous:true,drops:true}
const paused={...all,partners:false,housing:false,weekly:false,market:false,anonymous:false,drops:false}
test("home exposes AI, attempts, downloads and campus info, without repeating main CBT and Study tabs",()=>{
 assert.deepEqual(homeShortcutIds(paused),["tobix-ai","cbt-history","offline-cbt","talk","news"])
})
test("all available optional services become direct shortcuts with no duplicates",()=>{
 const ids=homeShortcutIds(all)
 assert.equal(ids.length,13)
 assert.equal(new Set(ids).size,13)
 for(const id of ["marketplace","drops","weekly-cbt","anonymous-talk","study-partners","housing","roommates","housing-payments"])assert.ok(ids.includes(id))
})
test("each capability is independently hidden when unavailable",()=>{
 for(const [cap,id] of Object.entries({ai:"tobix-ai",market:"marketplace",drops:"drops",weekly:"weekly-cbt",partners:"study-partners",anonymous:"anonymous-talk",history:"cbt-history",offline:"offline-cbt",talk:"talk",news:"news",roommates:"roommates",rentals:"housing-payments"}))assert.ok(!homeShortcutIds({...all,[cap]:false}).includes(id))
 assert.ok(!homeShortcutIds({...all,housing:false}).some(id=>["housing","roommates","housing-payments"].includes(id)))
})
