const {test}=require("node:test")
const assert=require("node:assert/strict")
const {readFileSync}=require("node:fs")
const Module=require("node:module")
const path=require("node:path")
const ts=require("typescript")
// Load the actual public route and its shared policy without a production deploy.
const original=Module._extensions[".ts"]
Module._extensions[".ts"]=(m,file)=>m._compile(ts.transpileModule(readFileSync(file,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,file)
const {GET}=require("./route.ts")
if(original)Module._extensions[".ts"]=original
else delete Module._extensions[".ts"]
const req=new Request("https://tobixfuoye.com.ng/api/unibix/releases/com.tobixtech.unibix")
const load=pkg=>GET(req,{params:Promise.resolve({packageId:pkg})})
test("release route stays quiet until an operator configures the correct channel, and supports withdrawal",async()=>{
  const key="UNIBIX_OFFICIAL_ANDROID_RELEASE", testKey="UNIBIX_TEST_ANDROID_RELEASE"
  const originals={[key]:process.env[key],[testKey]:process.env[testKey]}
  const live={build:42,version:"1.2.0",releasedAt:new Date(Date.now()-60_000).toISOString(),requiredAt:null,
    fullyAvailable:true,url:"https://play.google.com/store/apps/details?id=com.tobixtech.unibix"}
  try{
    delete process.env[key];delete process.env[testKey]
    const empty=await load("com.tobixtech.unibix")
    assert.equal(empty.status,200)
    assert.equal(empty.headers.get("Cache-Control"),"no-store, max-age=0")
    assert.equal((await empty.json()).release,null)
    process.env[key]=JSON.stringify(live)
    assert.equal((await (await load("com.tobixtech.unibix")).json()).release.build,42)
    assert.equal((await (await load("com.tobixtech.unibix.test")).json()).release,null)
    assert.equal((await load("other")).status,404)
    process.env[key]='{"build":99}'
    assert.equal((await load("com.tobixtech.unibix")).status,503)
    process.env[key]="null"
    assert.equal((await (await load("com.tobixtech.unibix")).json()).release,null)
  }finally{for(const [name,value] of Object.entries(originals)){if(value===undefined)delete process.env[name];else process.env[name]=value}}
})
