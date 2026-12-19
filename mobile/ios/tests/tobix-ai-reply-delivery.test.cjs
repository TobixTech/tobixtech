const {test}=require("node:test")
const assert=require("node:assert/strict")
const fs=require("node:fs")
const Module=require("node:module")
const ts=require("typescript")
const original=Module._extensions[".ts"]
Module._extensions[".ts"]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,f)
const {isReplyId,parseReplyJob,parseReplyOutcome,replyRequestId,replyJobTtl}=require("../src/tobix-ai/reply-job-model.ts")
const {parsePushRoute}=require("../src/push/model.ts")
if(original)Module._extensions[".ts"]=original;else delete Module._extensions[".ts"]
const id="ebec0000-7db0-4b95-9cb8-80d283a59c74", other="ebec0000-7db0-4b95-9cb8-80d283a59c75"
test("a private notification cannot be routed without a valid UUID and AI route",()=>{
 assert.equal(isReplyId(id),true)
 for(const data of [{route:"tobix-ai"},{route:"tobix-ai",requestId:[id]},{route:"tobix-ai",requestId:"https://example.test/"}]){
  assert.equal(replyRequestId(data),null)
  assert.equal(parsePushRoute(data),null)
 }
 assert.equal(replyRequestId({route:"tobix-ai",requestId:id}),id)
 assert.equal(parsePushRoute({route:"tobix-ai",requestId:id}),"tobix-ai")
 assert.equal(parsePushRoute({route:"cbt"}),"cbt")
})
test("a job drops extra data, rejects invalid versions, and expires at 24 hours",()=>{
 const now=1723000000000
 const job={id,threadId:"thread-abc",threadVersion:now,createdAt:now,revision:0}
 assert.deepEqual(parseReplyJob(JSON.stringify({...job,message:"must not be restored"}),now),job)
 assert.deepEqual(parseReplyJob(JSON.stringify(job),now+replyJobTtl-1),job)
 for(const patch of [{createdAt:now-replyJobTtl},{createdAt:now+60001},{revision:-1},{threadVersion:0},{threadId:"../../foo"}])assert.equal(parseReplyJob(JSON.stringify({...job,...patch}),now),null)
})
test("only the requested reply id and a valid bounded answer are accepted",()=>{
 assert.equal(parseReplyOutcome({requestId:other,status:"ready",reply:"Other answer"},id),null)
 assert.equal(parseReplyOutcome({requestId:id,status:"ready",reply:"x".repeat(3001)},id),null)
 assert.deepEqual(parseReplyOutcome({requestId:id,status:"pending",reply:"Ignore"},id),{status:"pending"})
 assert.deepEqual(parseReplyOutcome({requestId:id,status:"ready",reply:"  Answer "},id),{status:"ready",answer:"Answer"})
})
