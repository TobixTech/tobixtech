import assert from "node:assert/strict"
import {test} from "node:test"
import {campusNoticeFromPush,officialCampusSource,urgentNoticeScope} from "./urgent-campus.ts"
import {parsePushRoute} from "./model.ts"
const id="866341bc-52fb-4fcd-93dc-67d7d4d4016a"
test("only validated notice payloads enter exact native notice path",()=>{
  assert.equal(parsePushRoute({route:"campus-notice",noticeId:id}),"campus-notice")
  assert.equal(campusNoticeFromPush({route:"campus-notice",noticeId:id}),id)
  for(const value of ["/news", "https://evil.example/notice", null, 4])assert.equal(parsePushRoute({route:"campus-notice",noticeId:value}),null)
  assert.equal(parsePushRoute({route:"cbt",noticeId:id}),"cbt")
  assert.equal(campusNoticeFromPush({route:"cbt",noticeId:id}),undefined)
})
test("external reference constrained to official public URLs",()=>{
  assert.equal(officialCampusSource("https://news.fuoye.edu.ng/exam-change"),"https://news.fuoye.edu.ng/exam-change")
  for(const value of ["https://news.fuoye.edu.ng.example.com/exam", "https://fuoye.edu.ng@ex.org/exam", "http://fuoye.edu.ng/exam", "https://fuoye.edu.ng/exam?to=elsewhere", "https://fuoye.edu.ng/"])assert.equal(officialCampusSource(value),undefined)
})
test("blocked or unavailable Android alert channel never opts a device in",()=>{
  assert.equal(urgentNoticeScope(undefined,0),false)
  assert.equal(urgentNoticeScope(0,0),false)
  assert.equal(urgentNoticeScope(4,0),"fuoye")
})
