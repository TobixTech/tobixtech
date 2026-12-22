const test=require('node:test')
const assert=require('node:assert/strict')
const ts=require('typescript')
const {readFileSync}=require('node:fs')
const next=require('next/server')
function load(path,modules={}){
 const out={}
 const body=ts.transpileModule(readFileSync(path,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
 new Function("exports","require","process",body)(out,key=>{
   if(key==="next/server")return next
   assert.ok(key in modules,key)
   return modules[key]
 },{env:{}})
 return out
}
const {appOrigin,appRoute}=load("lib/unibix/app-host.ts")
const {middleware}=load("middleware.ts",{
 "@/lib/unibix/app-host":{appOrigin,appRoute},
 "@/lib/unibix/discovery":load("lib/unibix/discovery.ts"),
 "@/lib/supabase/middleware":{updateSession:()=>next.NextResponse.next()},
 "@/lib/site-maintenance":{selectMaintenanceRule:()=>null}
})
const site="https://tobixfuoye.com.ng"
async function visit(path,agent="iPhone Safari",origin=appOrigin){
 return middleware(new next.NextRequest(origin+path,{headers:{"user-agent":agent}}))
}
test("same-host shell on Apple and desktop, leaving existing domains alone",async()=>{
 for(const agent of ["iPhone CriOS","iPhone Safari","iPad","Windows Chrome","Macintosh Safari","Linux"]){
  const r=await visit("/",agent)
  assert.equal(r.headers.get("x-middleware-rewrite"),appOrigin+"/uni")
  assert.equal(r.headers.get("location"),null)
 }
 for(const origin of [site,appOrigin+".example.org"])assert.equal((await visit("/","Chrome",origin)).headers.get("x-middleware-rewrite"),null)
 assert.equal((await visit("/uni","Android Chrome")).headers.get("location"),site+"/unibix")
 for(const path of ["/admin","/api/admin/overview","/api/korapay/webhook"])assert.equal((await visit(path)).status,404)
 assert.equal((await visit("/api/korapay/webhook","",site)).status,200)
})
test("deep links, login, payment return and student APIs stay on the app host",async()=>{
 for(const [path,tab] of Object.entries({study:"study",cbt:"cbt",profile:"me",history:"attempts",downloads:"saved",campus:"campus"})){
  assert.equal((await visit("/"+path)).headers.get("location"),appOrigin+"/uni#"+tab)
 }
 for(const path of ["/uni","/auth/callback?code=fictional","/uni/account","/plus?payment=fictional","/api/plus","/payment/success","/study-partners","/marketplace"]){
   const r=await visit(path)
   assert.equal(r.headers.get("location"),null)
   assert.equal(r.headers.get("x-middleware-rewrite"),null)
 }
})
test("mock Supabase code exchange stays on original host, never a supplied destination",async()=>{
 const {GET}=load("app/auth/callback/route.ts",{
  "@/lib/admin-role":{hasTrustedAdminRole:()=>false},
  "@/lib/supabase/server":{createClient:()=>({auth:{
   exchangeCodeForSession:async code=>({error:code!=="ok"}),
   getUser:async()=>({data:{user:{id:"fixture"}}})
  }})}
 })
 for(const domain of [site,appOrigin]){
  for(const path of ["/plus","/admin","//example.org","@example.org","https://example.org","/\\example.org"]){
   const r=await GET(new next.NextRequest(domain+"/auth/callback?code=ok&next="+encodeURIComponent(path)))
   assert.equal(r.headers.get("location"),domain+(path==="/plus"?path:"/"))
  }
  assert.equal((await GET(new next.NextRequest(domain+"/auth/callback?code=bad"))).headers.get("location"),domain+"/auth/error")
 }
})
test("public discovery uses only the UniBix app host and four public pages",async()=>{
 const xml=await (await visit('/sitemap.xml')).text()
 assert.equal(xml.match(/<loc>/g).length,4)
 assert.ok(!xml.includes('tobixfuoye'))
 assert.ok((await (await visit('/robots.txt')).text()).includes('Sitemap: '+appOrigin+'/sitemap.xml'))
 for(const p of ['/ios','/windows','/mac']){
   const html=await (await visit(p)).text()
   assert.ok(html.includes('rel="canonical" href="'+appOrigin+p+'"'))
   assert.ok(xml.includes('<loc>'+appOrigin+p+'</loc>'))
   for(const file of ['/llms.txt','/llms-full.txt'])assert.ok((await (await visit(file)).text()).includes(appOrigin+p))
   assert.equal((await visit(p,'Chrome',site)).headers.get('x-middleware-next'),'1')
 }
 for(const ua of ['Android Chrome','iPhone','desktop']){
   const res=await visit('/',ua)
   assert.equal(res.headers.get('x-robots-tag'),null)
   assert.equal(res.headers.get('x-middleware-rewrite'),appOrigin+'/uni')
 }
})
