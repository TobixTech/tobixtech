import assert from "node:assert/strict"
import {test} from "node:test"
import {campuses, usableCampus} from "../campus/model.ts"
test("only an enabled known campus can be restored or selected", ()=>{
  assert.deepEqual(campuses.filter(c=>c.available).map(c=>c.id),["fuoye"])
  assert.equal(usableCampus("fuoye")?.name,"TobixFuoye")
  for(const id of ["", "FUOYE", "oau", "uniabuja", null, undefined, "external"]) assert.equal(usableCampus(id),null)
})
