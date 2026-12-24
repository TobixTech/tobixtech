const assert=require("node:assert/strict"),fs=require("node:fs"),ts=require("typescript"),Module=require("node:module")
const compile=(file,imports)=>{const source=fs.readFileSync(file,"utf8"),code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;const m=new Module(file,module);m.require=name=>Object.hasOwn(imports,name)?imports[name]:require(name);m._compile(code,file+".js");return m.exports}
const project=compile("lib/unibix/weekly-cbt-released.ts",{"server-only":{}})
let enabled=true,roundId="a0000000-0000-4000-8000-000000000001",rpcError=false,calls=[]
let payload=null
const db={rpc:async(name,args)=>{calls.push({name,args});return{data:payload,error:rpcError?{message:"Private DB internals"}:null}}}
const {GET}=compile("app/api/unibix/weekly-cbt/public-results/route.ts",{"@/lib/unibix/launch-controls":{readWeeklyLaunch:async db=>({enabled,roundId})},"@/lib/supabase/service":{createServiceClient:()=>db},"@/lib/unibix/weekly-cbt-released":project})
const read=async(host="https://app.unibix.com.ng",query="")=>{const response=await GET(new Request(host+"/api/unibix/weekly-cbt/public-results"+query));assert.equal(response.headers.get("cache-control"),"private, no-store");return{status:response.status,v:await response.json()}}
const safePayload={lane:"official",roundTitle:"Fixture official challenge",standings:[{place:1,label:"Ad•••",score:20,total:20,aiCreditsAwarded:5,fullName:"Ada Fictional",userId:"PRIVATE-ID",answers:{1:2}},{place:1,label:"Raw Name <script>",score:20,total:20,aiCreditsAwarded:null,email:"private@example.invalid"},{place:2,label:"Student a012345678",score:17,total:20,aiCreditsAwarded:null}],aiAwardedCount:1,airtimeAssignedCount:1,roundId:"PRIVATE-ROUND",correctOption:1,payment:{token:"PRIVATE-PAYMENT"}}
;(async()=>{
 let result=await read();assert.equal(result.status,200);assert.deepEqual(result.v,{released:false,standings:null,rewards:null})
 assert.equal(calls.at(-1).name,"unibix_cbt_released_standings");assert.deepEqual(calls.at(-1).args,{p_round:roundId,p_track:null})
 let before=calls.length;enabled=false;assert.equal((await read()).v.released,false);assert.equal(calls.length,before);enabled=true
 const saved=roundId;roundId=null;assert.equal((await read()).v.released,false);assert.equal(calls.length,before);roundId=saved
 assert.equal((await read(undefined,"?roundId=private")).status,400);assert.equal(calls.length,before)
 payload=safePayload
 const app=await read(),site=await read("https://tobixfuoye.com.ng")
 assert.equal(app.status,200);assert.deepEqual(app,site)
 assert.deepEqual(app.v,{released:true,roundTitle:"Fixture official challenge",standings:[{place:1,label:"Ad•••",score:20,total:20,aiCreditsAwarded:5},{place:1,label:"•••••",score:20,total:20,aiCreditsAwarded:null},{place:2,label:"•••••",score:17,total:20,aiCreditsAwarded:null}],rewards:{aiAwardedCount:1,airtimeAssignedCount:1}})
 for(const forbidden of ["Raw Name","<script>","PRIVATE-ID","PRIVATE-ROUND","private@example.invalid","Ada Fictional","correctOption","PRIVATE-PAYMENT","answers","Student a012345678"])assert.ok(!JSON.stringify(app.v).includes(forbidden))
 payload={...safePayload,lane:"revision",standings:[{place:1,label:"Fi•••",score:9,total:20,aiCreditsAwarded:null}],aiAwardedCount:0,airtimeAssignedCount:0}
 assert.equal((await read()).v.released,false)
 payload={...safePayload,standings:[{place:2,label:"Ad•••",score:19,total:20,aiCreditsAwarded:5}]};assert.equal((await read()).status,503)
 payload={...safePayload,airtimeAssignedCount:31};assert.equal((await read()).status,503)
 payload={...safePayload,standings:[{place:1,label:"Ad•••",score:21,total:20,aiCreditsAwarded:null}]};assert.equal((await read()).status,503)
 payload={...safePayload,standings:[{place:1,label:"Ad•••",score:20,total:20,aiCreditsAwarded:5}],aiAwardedCount:0};assert.equal((await read()).status,503)
 rpcError=true;result=await read();assert.equal(result.status,503);assert.ok(!JSON.stringify(result.v).includes("Private DB"));rpcError=false
 payload=null;assert.equal((await read()).v.released,false)
 console.log("Actual public GET on each host: selected official-only, no auth, no-store, hidden/disabled/invalid, mask and award DTO safeguards passed")
})().catch(e=>{console.error(e);process.exitCode=1})
