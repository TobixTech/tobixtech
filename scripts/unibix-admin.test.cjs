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

function loadModule(file, dependencies={}){
  const result={}
  const compiled=ts.transpileModule(readFileSync(file,"utf8"),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
  }).outputText
  new Function("exports","require",compiled)(result,id=>dependencies[id])
  return result
}

test("verified admin only, private counts, independent unavailable states",async()=>{
  let user, calls=0
  const db={from(table){
    return {select(fields,options){
      assert.deepEqual(options,{head:true,count:"exact"})
      calls++
      function filter(){return table==="agreement_codes"?{error:true}:{count:0}}
      return {eq:filter,is:filter,not:filter}
    }}
  }}
  const route=loadModule("app/api/admin/overview/route.ts",{
    "@/lib/admin-role":loadModule("lib/admin-role.ts"),
    "@/lib/supabase/server":{createClient:()=>({auth:{getUser:()=>({data:{user}})}})},
    "@/lib/supabase/service":{createServiceClient:()=>db},
  })
  const get=(view="all")=>route.GET(new Request("https://example.test/api/admin/overview?view="+view))
  const admin={email_confirmed_at:"verified",app_metadata:{role:"admin"}}
  for(user of [null,{email_confirmed_at:"verified",user_metadata:{role:"admin"}},{...admin,is_anonymous:true},{...admin,email_confirmed_at:null}]){
    assert.equal((await get()).status,403)
  }
  assert.equal(calls,0)
  user=admin
  const response=await get()
  assert.equal(response.headers.get("cache-control"),"private, no-store")
  assert.deepEqual((await response.json()).counts,{exams:0,partners:0,agreements:null})
  assert.deepEqual((await (await get("unibix")).json()).counts,{drafts:0,packs:0,reports:0})
  assert.equal(calls,6)
})

test("each workspace has one group and UniBix links resolve",()=>{
  const {WORKSPACE_GROUPS,titles}=loadModule("app/admin/directory.ts")
  assert.deepEqual(WORKSPACE_GROUPS.flatMap(g=>g.sections).sort(),Object.keys(titles).sort())
  const {adminSections,sectionHref}=loadModule("app/admin/unibix/sections.ts")
  const routes=adminSections.map(sectionHref)
  assert.equal(new Set(routes).size,routes.length)
  const panel=readFileSync("app/admin/unibix/[section]/page.tsx","utf8")
  for(const entry of adminSections){
    const page="app"+sectionHref(entry)+"/page.tsx"
    assert.ok(require("node:fs").existsSync(page)||panel.includes('case "'+entry.id+'"'),entry.id)
  }
})
