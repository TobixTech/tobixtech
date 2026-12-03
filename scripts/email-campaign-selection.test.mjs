import assert from "node:assert/strict"
import test from "node:test"
import {
  decodeCampaignAudience, encodeCampaignAudience, normalizeCampaignEmail, resolveCampaignSelection,
} from "../lib/email-campaign-selection.ts"

const students=["one","two","three"].map((name,index)=>({
  id:("00000000-0000-4000-8000-00000000000"+(index+1)),
  name,email:name+"@example.test",
}))

test("mixed comma and newline paste normalizes and selects exactly three eligible users",()=>{
  const value=resolveCampaignSelection(students,[], "ONE@example.test, two@example.test\nthree@example.test")
  assert.deepEqual(new Set(value.selected.map(s=>s.email)),new Set(students.map(s=>s.email)))
  assert.equal(value.skipped,0)
})

test("combining selected IDs and pasted addresses counts duplicates, invalid and ineligible",()=>{
  const value=resolveCampaignSelection(students,[students[0].id],"ONE@example.test, two@example.test\nother@example.test, wrong")
  assert.equal(value.selected.length,2)
  assert.deepEqual([value.duplicate,value.ineligible,value.invalid,value.skipped],[1,1,1,3])
})

test("a revoked address cannot re-enter via an ID or a pasted email",()=>{
  const value=resolveCampaignSelection(students.slice(1),[students[0].id],"one@example.test")
  assert.equal(value.selected.length,0)
  assert.equal(value.ineligible,2)
})

test("empty, invalid and legacy audiences never fall back to all recipients",()=>{
  assert.deepEqual(decodeCampaignAudience("opted_in"),[])
  assert.deepEqual(decodeCampaignAudience(null),[])
  assert.deepEqual(resolveCampaignSelection(students,[],"").selected,[])
  for(const invalid of ["x","a@@example.test",".a@example.test","a..b@example.test","a@-example.test","a@example.z-"]){
    assert.equal(normalizeCampaignEmail(invalid),"")
  }
})

test("draft audience keeps only distinct profile IDs and no raw addresses",()=>{
  const raw=encodeCampaignAudience([students[0].id,students[0].id,students[0].email,students[2].id])
  assert.equal(raw.includes("@"),false)
  assert.deepEqual(decodeCampaignAudience(raw),[students[0].id,students[2].id])
})
