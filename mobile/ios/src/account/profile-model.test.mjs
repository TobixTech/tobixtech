import assert from "node:assert/strict"
import {test} from "node:test"
import {normalizedDisplayName} from "./profile-model.ts"
test("display name rejects empty, oversized, and hidden control characters",()=>{
  for(const bad of [undefined,3,"","x","a".repeat(65),"a\u0000b","a\u202eb"])assert.equal(normalizedDisplayName(bad),null)
  assert.equal(normalizedDisplayName("  Ada   Ikeh  "),"Ada Ikeh")
  assert.equal(normalizedDisplayName("Ọlá"),"Ọlá")
})
