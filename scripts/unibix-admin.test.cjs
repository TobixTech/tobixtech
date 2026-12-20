// Exercise the route against an isolated database double. Never contact production.
const test=require("node:test")
const assert=require("node:assert/strict")
const ts=require("typescript")
const {readFileSync}=require("node:fs")
const source=readFileSync("app/api/admin/unibix/features/route.ts","utf8")
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
function fixture(admin=true){
  let writes=0
  const state={drops:false,studyPartners:false,weeklyCbt:false}
  const db={from(table){
    let key=table==="drops_settings"?"drops":null,expected,next
    return {
      update({enabled}){next=enabled;return this},
      eq(k,v){if(k==="feature")key=v;if(k==="enabled")expected=v;return this},
      select(){return this},
      maybeSingle(){
        if(state[key]!==expected)return {data:null}
        writes++
        state[key]=next
        return {data:{enabled:next}}
      }
    }
  }}
  const deps={
    hasTrustedAdminRole:()=>admin,createServiceClient:()=>db,
    createClient:()=>({auth:{getUser:()=>({data:{user:{email_confirmed_at:"verified"}}})}}),
    readLaunchState:()=>state,launchFeatures:Object.keys(state),readWeeklyLaunch:()=>({roundId:null})
  }
  const route={}
  new Function("exports","require",js)(route,()=>deps)
  return {writes:()=>writes,patch:(feature,enabled,origin="https://example.test")=>route.PATCH(new Request("https://example.test/api/admin/unibix/features",{
    method:"PATCH",headers:{origin},body:JSON.stringify({feature,enabled})
  }))}
}
test("staff role, origin, payload and scheduled round are required",async()=>{
  const user=fixture(false), staff=fixture()
  assert.equal((await user.patch("drops",true)).status,403)
  assert.equal((await staff.patch("drops",true,"https://other.test")).status,403)
  assert.equal((await staff.patch("drops","true")).status,400)
  assert.equal((await staff.patch("weeklyCbt",true)).status,409)
  assert.equal(user.writes()+staff.writes(),0)
})
test("stale actions do not repeat a launch or pause",async()=>{
  for(const key of ["studyPartners","drops"]){
    const staff=fixture()
    for(const enabled of [true,false]){
      const response=await staff.patch(key,enabled)
      assert.equal((await response.json()).features[key],enabled)
      assert.equal((await staff.patch(key,enabled)).status,409)
    }
    assert.equal(staff.writes(),2)
  }
})
