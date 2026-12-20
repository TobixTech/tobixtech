const test=require("node:test"), assert=require("node:assert/strict")
const ts=require("typescript"),fs=require("node:fs")
function load(name,globals={}){
  const js=ts.transpileModule(fs.readFileSync("lib/cbt/"+name+".ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
  const out={}
  new Function("exports","globalThis","process",js)(out,globals,{env:{NODE_ENV:"production"}})
  return out
}
test("100 quick answers in 20 batches, revisions, clears and deadline",()=>{
  const {changesSince,saveDelay}=load("batch")
  let sent={},now={},calls=0,rows=0
  for(let i=0;i<100;i++){
    now[i]="a"
    const changed=Object.keys(changesSince(sent,now)).length
    if(!saveDelay(changed,2000,300)){calls++;rows+=changed;sent={...now}}
  }
  assert.equal(calls,20);assert.equal(rows,100)
  now[3]="b"; delete now[2]
  assert.deepEqual(changesSince(sent,now),{2:null,3:"b"})
  assert.equal(saveDelay(1,30000,300),0);assert.equal(saveDelay(1,0,12),0)
})
test("published cache reuses values, skips misses and tolerates faults",async()=>{
  const map=new Map()
  const edge={match:k=>map.get(k)?.clone(),put:(k,v)=>map.set(k,v)}
  const {publicData}=load("public-cache",{caches:{default:edge}})
  assert.equal(await publicData("exams",async()=>null),null)
  assert.equal(map.size,0)
  await publicData("exams",async()=>[1])
  assert.deepEqual(await publicData("exams",()=>assert.fail()),[1])
  edge.match=()=>{throw Error()}
  assert.deepEqual(await publicData("exams",async()=>[2]),[2])
})
