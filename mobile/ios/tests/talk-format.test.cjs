const assert=require("node:assert/strict")
const {test}=require("node:test")
const fs=require("node:fs"),ts=require("typescript")
const {runInNewContext}=require("node:vm")
const js=ts.transpileModule(fs.readFileSync("src/campus/talk-format.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
const api={}
runInNewContext(js,{exports:api,URL})
test("native Talk renders editorial headings and text structure without inline ads",()=>{
 const blocks=api.talkBlocks("## Admission **news**\n\n- Next step\n\n> Take your ID\n\n---\n\n/ADS\\\n")
 assert.deepEqual(Array.from(blocks,b=>b.kind),["heading","item","quote","rule"])
 assert.equal(blocks[0].level,2)
 assert.equal(blocks[0].value[1].kind,"bold")
 assert.equal(api.talkExcerpt("## [Campus article](/talk/example-post)"),"Campus article")
})
test("editorial HTTPS links are validated and canonical Talk slugs stay native",()=>{
 for(const bad of ["javascript:alert(1)","intent://example.com","//evil.com","/\\evil.com","https://user@fuoye.edu.ng","http://fuoye.edu.ng","https://127.0.0.1","https://host.local","https://fuoye.edu.ng:8080"]) assert.equal(api.safeTalkLink(bad),null,bad)
 assert.equal(api.safeTalkLink("/talk/example-post").talkSlug,"example-post")
 assert.equal(api.safeTalkLink("https://fuoye.edu.ng/admission").url,"https://fuoye.edu.ng/admission")
 assert.equal(api.talkInline("[Unsafe](javascript:alert)")[0].kind,"text")
})
