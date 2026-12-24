const assert=require("node:assert/strict"),fs=require("node:fs"),ts=require("typescript"),Module=require("node:module"),{JSDOM}=require("jsdom")
const dom=new JSDOM('<!doctype html><div id="app"></div>',{url:"https://app.unibix.com.ng/weekly-cbt",pretendToBeVisual:true})
global.window=dom.window;global.document=dom.window.document;global.sessionStorage=dom.window.sessionStorage;global.HTMLElement=dom.window.HTMLElement;global.IS_REACT_ACT_ENVIRONMENT=true
const React=require("react"),{createRoot}=require("react-dom/client"),{act}=React
const compile=(file,imports)=>{const code=ts.transpileModule(fs.readFileSync(file,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;const m=new Module(file,module);m.require=name=>Object.hasOwn(imports,name)?imports[name]:require(name);m._compile(code,file+".js");return m.exports}
require.extensions[".tsx"]=require.extensions[".ts"]=(m,p)=>m._compile(ts.transpileModule(fs.readFileSync(p,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,p)
require.extensions[".css"]=m=>m.exports={default:new Proxy({},{get:(_,key)=>String(key)})}
const project=compile("lib/unibix/weekly-cbt-released.ts",{"server-only":{}})
let payload=null,error=false,signedIn=false,open=false,calls=[]
const db={rpc:async(name,args)=>{assert.equal(name,"unibix_cbt_released_standings");assert.equal(args.p_track,null);return{data:payload,error:error?{message:"PRIVATE_ERROR"}:null}}}
const {GET}=compile("app/api/unibix/weekly-cbt/public-results/route.ts",{"@/lib/unibix/launch-controls":{readWeeklyLaunch:async()=>({enabled:true,roundId:"fixture-round"})},"@/lib/supabase/service":{createServiceClient:()=>db},"@/lib/unibix/weekly-cbt-released":project})
const now=Date.now(),closed={id:"fixture-round",title:"Fixture event",state:"closed",opens_at:new Date(now-7200000).toISOString(),closes_at:new Date(now-3600000).toISOString(),duration_seconds:900,questionCount:20}
const openRound={...closed,state:"open",closes_at:new Date(now+3600000).toISOString()}
const tracks=[{id:"mixed",title:"Mixed",kind:"mixed",prizeEligible:true,questionCount:20,duration_seconds:900,attempt:{deadline:closed.closes_at,submitted_at:closed.closes_at},result:{score:12,total:20}},{id:"subject",title:"Computing",kind:"subject",prizeEligible:false,questionCount:15,duration_seconds:600,attempt:null}]
const fixture={lane:"official",roundTitle:"Fixture event",standings:[{place:1,label:"Ad•••",score:20,total:20,aiCreditsAwarded:5,fullName:"Ada Private",userId:"PRIVATE-ID"},{place:2,label:"Unsafe Raw Name",score:18,total:20,aiCreditsAwarded:null,answers:{1:2}}],aiAwardedCount:1,airtimeAssignedCount:2}
global.fetch=async(url,opts={})=>{
 if(opts.method==="GET"){calls.push("GET");assert.equal(opts.credentials,"omit");return GET(new Request(window.location.origin+url))}
 const q=JSON.parse(opts.body);calls.push(q.action)
 if(!signedIn)return Response.json({error:"Sign in to your FUOYE student account."},{status:401})
 const selected=q.trackId??"mixed"
 if(q.action==="status")return Response.json({round:open?openRound:closed,tracks,trackId:selected,attempt:selected==="mixed"?tracks[0].attempt:null,leaderboardReleased:!open,result:selected==="mixed"?{score:12,total:20}:null,serverNow:new Date().toISOString()})
 if(q.action==="leaderboard")return Response.json({standings:[{place:1,label:"Fi•••",score:10,total:15,aiCreditsAwarded:null}]})
 throw new Error("Unexpected request "+q.action)
}
const {WeeklyCbtWeb}=require("../app/weekly-cbt/weekly-cbt-web.tsx")
const flush=()=>new Promise(r=>setTimeout(r,20))
let root
const body=()=>document.body.textContent
const card=()=>document.getElementById("public-standings")
async function mount(host,round){dom.reconfigure({url:host+"/weekly-cbt"});root=createRoot(document.getElementById("app"));await act(async()=>{root.render(React.createElement("main",{className:"page"},React.createElement(WeeklyCbtWeb,{publicRound:round,initialNow:now})));await flush()})}
async function unmount(){await act(async()=>root.unmount());root=null}
async function tap(t){const b=[...document.querySelectorAll("button")].find(x=>x.textContent.includes(t));assert.ok(b,t);await act(async()=>{b.click();await flush()})}
;(async()=>{
 for(const host of ["https://app.unibix.com.ng","https://tobixfuoye.com.ng"]){
  signedIn=false;open=false;payload=null;error=false;await mount(host,closed)
  assert.ok(card());assert.match(card().textContent,/not been released yet/);assert.match(body(),/Sign in or join UniBix/);assert.equal(card().querySelector("ol"),null)
  payload=fixture;await tap("Refresh results")
  assert.match(card().textContent,/Ad•••/);assert.match(card().textContent,/20\/20/);assert.match(card().textContent,/5 AI credits awarded/);assert.match(card().textContent,/Airtime assigned to 2 recipients/);assert.match(card().textContent,/Delivery is not confirmed/)
  assert.equal(card().querySelectorAll("li").length,2);for(const privateText of ["Ada Private","PRIVATE-ID","Unsafe Raw Name",'"answers":'])assert.ok(!document.body.innerHTML.includes(privateText))
  if(process.env.PUBLIC_RESULTS_LAYOUT_DIR)fs.writeFileSync(require("node:path").join(process.env.PUBLIC_RESULTS_LAYOUT_DIR,"released-"+new URL(host).hostname+".html"),"<!doctype html><meta name=viewport content='width=device-width, initial-scale=1'><style>:root{--card:#102731;--foreground:#edf8fa;--muted-foreground:#aac2c8}*{box-sizing:border-box}body{margin:0;background:#0b1921;color:var(--foreground);font-family:Arial,sans-serif}button,a{font:inherit}"+fs.readFileSync("app/weekly-cbt/weekly-cbt.module.css","utf8")+"</style>"+document.getElementById("app").innerHTML+"<script>document.body.dataset.viewport=innerWidth;document.body.dataset.scroll=document.documentElement.scrollWidth;document.body.dataset.board=document.getElementById('public-standings').scrollWidth;document.body.dataset.ret=Math.round(document.querySelector('#public-standings button').getBoundingClientRect().height);</script>")
  payload=null;await tap("Refresh results");assert.match(card().textContent,/not been released yet/);assert.equal(card().querySelector("ol"),null)
  error=true;await tap("Refresh results");assert.match(card().textContent,/Could not verify/);assert.equal(card().querySelector("ol"),null);assert.ok(!body().includes("PRIVATE_ERROR"))
  await unmount()
 }
 signedIn=true;payload=fixture;error=false;await mount("https://app.unibix.com.ng",closed)
 assert.match(body(),/12\/20/);assert.match(card().textContent,/Public leaderboard/)
 await tap("Computing");await tap("View this track’s standings")
 assert.match(body(),/Computing standings/);assert.match(body(),/Separate revision track/);assert.match(body(),/Fi•••/);assert.match(card().textContent,/Ad•••/);await unmount()
 signedIn=false;open=true;payload=fixture;const before=calls.filter(x=>x==="GET").length;await mount("https://tobixfuoye.com.ng",openRound)
 assert.equal(card(),null);assert.equal(calls.filter(x=>x==="GET").length,before);await unmount()
 console.log("Mounted actual WeeklyCbtWeb plus actual GET: both host entrypoints, signed-out release, privacy, award labels, withdrawal and errors, private own result and subject lane preserved; open round no public query")
})().catch(async e=>{console.error(e);if(root)await unmount();process.exitCode=1})
