import {test} from "node:test"
import assert from "node:assert/strict"
import {incomingShare,sharedPath,shareUrl,resolveExamPayload} from "./model.ts"
import {readFileSync} from "node:fs"
const host="https://app.tobixfuoye.com.ng"
const id="acc31308-1208-4ac3-8a13-000000000001"
test("short codes preserve exact case and map to CBT",()=>{
 assert.deepEqual(incomingShare(host+"/s/CBn6CJov?utm_source=share"),{view:"cbt",code:"CBn6CJov",path:"/s/CBn6CJov"})
 assert.equal(shareUrl("/s/CBn6CJov"),host+"/s/CBn6CJov")
})
test("direct routes open exact in-app objects or matching sections",()=>{
 for(const [path,view,targetId] of [["/exam-practice/exams/"+id,"cbt",id],["/study-resources/guides/cos-101","study","cos-101"],["/talk/testing","talk","testing"],["/news","news"],["/accommodation","housing"],["/accommodation/roommate","roommates"]]){
  const target=incomingShare(host+path)
  assert.equal(target?.view,view);assert.equal(target?.id,targetId)
 }
})
test("excludes spoof hosts, passwords, non-HTTPS, private and malformed routes",()=>{
 for(const link of ["http://app.tobixfuoye.com.ng/s/CBn6CJov",host+".example/s/CBn6CJov","https://app.tobixfuoye.com.ng@bad.test/s/CBn6CJov","https://x@app.tobixfuoye.com.ng/s/CBn6CJov",host+":443/s/CBn6CJov",host+"/admin",host+"/account",host+"/s/%43Bn6CJov",host+"/x/../s/CBn6CJov",host+"/talk/category/news",host+"/talk/community-questions"]){assert.equal(incomingShare(link),null,link)}
 assert.equal(sharedPath("//other.test"),null)
})
test("resolver accepts only a valid exam identity with bounded title",()=>{
 assert.deepEqual(resolveExamPayload({id,title:"Example CBT"}),{id,title:"Example CBT"})
 assert.equal(resolveExamPayload({id:"evil",title:"Example CBT"}),null)
 assert.equal(resolveExamPayload({id,title:" ".repeat(3)}),null)
 assert.equal(resolveExamPayload({id,title:"A".repeat(251)}),null)
})
test("Expo config and direct Android build include the same verified scopes",()=>{
 const config=JSON.parse(readFileSync(new URL("../../app.json",import.meta.url),"utf8")).expo
 const manifest=readFileSync(new URL("../../android/app/src/main/AndroidManifest.xml",import.meta.url),"utf8")
 const filter=config.android.intentFilters.find(value=>value.autoVerify)
 assert.ok(filter);assert.ok(manifest.includes('android:autoVerify="true"'))
 for(const row of filter.data){assert.equal(row.host,"app.tobixfuoye.com.ng");assert.ok(manifest.includes('android:host="'+row.host+'" android:'+(row.path?"path":"pathPrefix")+'="'+(row.path??row.pathPrefix)+'"'))}
})
