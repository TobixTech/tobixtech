const {test}=require("node:test")
const assert=require("node:assert/strict")
const {readFileSync}=require("node:fs")
const {stripTypeScriptTypes}=require("node:module")
function compile(source,modules){
 const src=stripTypeScriptTypes(source,{mode:"transform"})
 .replace(/^import "server-only";?$/gm,"")
 .replace(/^import \{([^}]+)\} from "([^"]+)";?/gm,'const {$1}=require("$2");')
 .replace(/export const uuid\s*=/g,"const uuid=")
 .replace(/export function reply/,"function reply")
 .replace(/export async function service/,"exports.service=async function service")
 const mod={exports:{}}
 new Function("exports","require","process",src)(mod.exports,n=>{assert.ok(n in modules,n);return modules[n]},{env:{}})
 return mod.exports.service
}
test("summary and access disclose only true plan advantages; equal quotas and paused sales do not advertise upgrades",async()=>{
 let policy={sales:true,basic_sets:2,plus_sets:10,basic_ai:3,plus_ai:3,ai_meter:true,basic_chapters:2},preview=false,level="Basic",accessSales=true
 const rows={data:[],error:null},db={from:()=>({select(){return this},eq(){return this},order(){return this},limit(){return rows}})}
 const service=compile(readFileSync("lib/revenue/service.ts","utf8"),{
 "./core":{previewOnly:()=>preview,ready:()=>true,policy:async()=>policy,allowance:async()=>({level,sales:accessSales,sets:0,ai:0,chapters:2})},
 "./payments":{},"@/lib/supabase/service":{createServiceClient:()=>db},"@/lib/unibix/launch-controls":{}
 })
 const get=async(op)=> (await service({userId:"fixture",email:"fixture@example.test"},{op})).json()
 for(const op of ["summary","access"]){
  let a=await get(op);assert.deepEqual(a.upgrade,{cbt:true,ai:false,study:true});assert.equal(a.chapters,2);assert.equal("basic_ai" in a,false)
 }
 policy.plus_ai=10
 assert.deepEqual((await get("summary")).upgrade,{cbt:true,ai:true,study:true})
 policy.ai_meter=false
 assert.equal((await get("summary")).upgrade.ai,false)
 policy.plus_sets=2;policy.basic_chapters=100
 assert.deepEqual((await get("summary")).upgrade,{cbt:false,ai:false,study:false})
 policy.plus_sets=10;policy.ai_meter=true;policy.basic_chapters=2;accessSales=false
 assert.deepEqual((await get("access")).upgrade,{cbt:false,ai:false,study:false})
 preview=true
 assert.deepEqual((await get("summary")).upgrade,{cbt:false,ai:false,study:false})
})
