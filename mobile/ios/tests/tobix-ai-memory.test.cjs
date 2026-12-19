const {test}=require("node:test")
const assert=require("node:assert/strict")
const fs=require("node:fs")
const Module=require("node:module")
const ts=require("typescript")
const original=Module._extensions[".ts"]
Module._extensions[".ts"]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,f)
const {decodeAiMemory,blankAiMemory,cleanMemoryNote,relevantCampusTopics,memoryCommand,withMemoryPrompt}=require("../src/tobix-ai/memory-model.ts")
const {aiMemoryKey,readAiMemory,writeAiMemory}=require("../src/tobix-ai/memory-store.ts")
if(original)Module._extensions[".ts"]=original;else delete Module._extensions[".ts"]
const profile={displayName:"Test Name",campus:"fuoye",email:"private@example.test"}
const past=[{role:"user",content:"Find a hostel near a private street at 123 Example."},{role:"assistant",content:"Try campus news and support."}]
test("defaults off and doesn't add any profile or past-chat context while off",()=>{
 const input="Suggest an off-campus room"
 assert.deepEqual(decodeAiMemory(null),blankAiMemory)
 assert.equal(withMemoryPrompt(input,{...blankAiMemory,profile:true,pastTopics:true},profile,past),input)
})
test("only opted-in profile fields and relevant broad prior topics are added",()=>{
 const prompt="Any housing tips?"
 const m={...blankAiMemory,enabled:true,profile:true,pastTopics:true}
 const sent=withMemoryPrompt(prompt,m,profile,past)
 assert.match(sent,/Campus: FUOYE\. Preferred first name: Test\./)
 assert.match(sent,/Relevant prior chat topics: Housing and renting\./)
 assert.doesNotMatch(sent,/Name|private@example|Example|street|Campus news|support/)
 assert.equal(withMemoryPrompt(prompt,{...m,profile:false,pastTopics:false},profile,past),prompt)
 assert.deepEqual(relevantCampusTopics("Campus news?",past),[])
})
test("approved notes are relevance-gated, bounded, and leave the current message intact",()=>{
 const input="What is a good CBT study plan?"
 const m={...blankAiMemory,enabled:true,notes:[{id:"one1",text:"I prefer short CBT explanations"},{id:"two2",text:"I prefer subletting"},{id:"three3",text:"Phone number 08012345678"}]}
 const sent=withMemoryPrompt(input,m,profile,past)
 assert.ok(sent.startsWith(input))
 assert.match(sent,/short CBT explanations/)
 assert.doesNotMatch(sent,/subletting|08012345678/)
 const full="a".repeat(900)
 assert.equal(withMemoryPrompt(full,{...m,profile:true},profile,past),full)
})
test("prompts to remember open a review rather than silently saving credentials",()=>{
 assert.deepEqual(memoryCommand("Remember that I prefer CBT"),{type:"save",text:"I prefer CBT"})
 assert.deepEqual(memoryCommand("What do you remember about me?"),{type:"open"})
 assert.equal(memoryCommand("Do you remember our chat?"),null)
 assert.equal(cleanMemoryNote("My OTP is 123456"),null)
 assert.equal(decodeAiMemory('{"enabled":true,"notes":[{"id":"good1","text":"My email is test@example.test"}]}').notes.length,0)
})
test("memory is scoped to the signed-in account, can be disabled, and is separate from chat history",async()=>{
 const state=new Map()
 const db={getFirstAsync:async(_,k)=>state.has(k)?{value:state.get(k)}:null,runAsync:async(_,k,v)=>{state.set(k,v)}}
 const p="first@example.test",q="second@example.test"
 assert.notEqual(aiMemoryKey(p),aiMemoryKey(q))
 await writeAiMemory(db,p,{...blankAiMemory,enabled:true,notes:[{id:"note1",text:"Short CBT answers"}]})
 assert.deepEqual(await readAiMemory(db,q),blankAiMemory)
 assert.equal((await readAiMemory(db," FIRST@example.test ")).notes.length,1)
 await writeAiMemory(db,p,{...blankAiMemory,notes:[]})
 assert.deepEqual(await readAiMemory(db,p),blankAiMemory)
})
