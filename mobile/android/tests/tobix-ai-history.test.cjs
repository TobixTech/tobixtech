const {test}=require("node:test")
const assert=require("node:assert/strict")
const fs=require("node:fs")
const Module=require("node:module")
const {DatabaseSync}=require("node:sqlite")
const ts=require("typescript")
const compile=Module._extensions[".ts"], load=Module._load
const local=new DatabaseSync(":memory:")
const adapter={
  execAsync:async sql=>local.exec(sql),
  getAllAsync:async(sql,...args)=>local.prepare(sql).all(...args),
  runAsync:async(sql,...args)=>local.prepare(sql).run(...args),
  withTransactionAsync:async fn=>{
    local.exec("BEGIN")
    try{await fn();local.exec("COMMIT")}catch(error){local.exec("ROLLBACK");throw error}
  },
}
Module._extensions[".ts"]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,f)
Module._load=function(name,...rest){
  if(name==="expo-sqlite")return {openDatabaseAsync:async name=>{
    assert.equal(name,"unibix-ai-history.db");return adapter
  }}
  return load.call(this,name,...rest)
}
const {saveChat,loadChats,deleteChat}=require("../src/tobix-ai/history-store.ts")
const {appendChatReply,makeChat,restoreChat,serializeChat,historyThreadLimit,historyTurnLimit}=require("../src/tobix-ai/history-model.ts")
const {aiContext}=require("../src/tobix-ai/model.ts")
Module._load=load
if(compile)Module._extensions[".ts"]=compile;else delete Module._extensions[".ts"]
const a="first@example.test",b="second@example.test"
const draft=(id,prompt,at)=>({...makeChat(id,prompt,at),pending:prompt})
test("persists interrupted sends and replies, scoped to signed-in account",async()=>{
  const first=draft("thread-shared-id","Help with study",1000)
  await saveChat(a,first)
  assert.equal((await loadChats("  FIRST@EXAMPLE.TEST "))[0].pending,"Help with study")
  assert.deepEqual(await loadChats(b),[])
  await saveChat(b,draft(first.id,"Other account",1001))
  const answered=appendChatReply(first,"Help with study","Start with a 20-minute session.",1002)
  await saveChat(a,answered)
  assert.deepEqual((await loadChats(a))[0],answered)
  assert.equal((await loadChats(b))[0].pending,"Other account")
  assert.equal((await loadChats(a))[0].pending,null)
  await deleteChat(a,first.id)
  assert.deepEqual(await loadChats(a),[])
  assert.equal((await loadChats(b)).length,1)
})
test("queues concurrent saves and deletion without resurrecting a chat",async()=>{
  const account="queue@example.test",id="thread-queued"
  await Promise.all([saveChat(account,draft(id,"One",2000)),deleteChat(account,id)])
  assert.deepEqual(await loadChats(account),[])
})
test("bounds retained conversations without deleting other account history",async()=>{
  const account="limit@example.test"
  for(let i=0;i<historyThreadLimit+3;i++)await saveChat(account,draft("thread-limit-"+i,"Practice "+i,3000+i))
  const rows=await loadChats(account)
  assert.equal(rows.length,historyThreadLimit)
  assert.equal(rows[0].title,"Practice "+(historyThreadLimit+2))
  assert.equal(rows.at(-1).title,"Practice 3")
  assert.equal((await loadChats(b)).length,1)
})
test("retains complete pairs within limits, sends only a bounded recent context",()=>{
  let row=makeChat("thread-long","Long chat",4000)
  for(let i=0;i<24;i++)row=appendChatReply(row,"Prompt "+i,"Answer "+i,4001+i)
  assert.equal(row.turns.length,historyTurnLimit)
  assert.equal(row.turns[0].content,"Prompt 4")
  assert.equal(aiContext(row.turns,"Follow-up").length,9)
  assert.equal(aiContext(row.turns,"Follow-up").at(-1).content,"Follow-up")
  assert.equal(restoreChat({id:row.id,title:row.title,updated_at:row.updatedAt,transcript:serializeChat(row)}).turns.length,40)
})
test("malformed or unsafe stored content is ignored",()=>{
  const row={id:"thread-corrupt",title:"Example",updated_at:1000,transcript:'{"turns":[{"role":"assistant","content":"orphan"}],"pending":null}'}
  assert.equal(restoreChat(row),null)
  assert.equal(restoreChat({...row,transcript:"{broken"}),null)
  assert.throws(()=>appendChatReply(makeChat("thread-valid","valid",1),"question","\u202e",3))
})
