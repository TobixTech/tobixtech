// Browser exercise with synthetic identity and no external network.
const {chromium}=require("playwright")
const assert=require("node:assert/strict")
const source=require("node:fs").readFileSync("components/email-gate-modal.tsx","utf8")
 .replace('import { createClient } from "@/lib/supabase/client"', 'const createClient=()=>window.fake')
 .replace('import { getDeviceId, getLocalUserInfo, restoreUserProfile, saveUserInfo } from "@/lib/user-profile"', 'const getDeviceId=()=>"tbx-test",getLocalUserInfo=()=>null,restoreUserProfile=p=>window.restored=p,saveUserInfo=()=>{}')
const js=require('esbuild').buildSync({bundle:true,write:false,jsx:"automatic",stdin:{resolveDir:process.cwd(),loader:'tsx',contents:source+`
import {createRoot} from "react-dom/client"
createRoot(document.body).render(<EmailGateModal campusAccount verifiedEmail={window.start} onComplete={()=>window.done=true}/>)
`}}).outputFiles[0].text
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
 try{
 for(const mode of ['resume','otp','changed']){
 const page=await browser.newPage({viewport:{width:390,height:840}})
 page.setDefaultTimeout(3500)
 const email='student@example.org'
 let lookups=0
 await page.route('**/*',r=>{
   if(r.request().url().endsWith('/api/profile/lookup')){
     lookups++
     return r.fulfill({json:{exists:true,profile:{email,id:'student',name:'Student'}}})
   }
   return r.fulfill({contentType:'text/html',body:'<body></body>'})
 })
 await page.goto('https://app.unibix.com.ng/uni/account')
 await page.evaluate(({mode,email})=>{
   window.start=mode==='otp'?undefined:email
   window.fake={auth:{
     getUser:async()=>({data:{user:{email:mode==='changed'?'other@example.org':email,email_confirmed_at:'confirmed'}}}),
     signInWithOtp:async payload=>{window.sent=payload;return {}},
     verifyOtp:async payload=>{window.checked=payload;return {}}
   }}
 },{mode,email})
 await page.addScriptTag({content:js})
 await page.getByText("Continue with TobixFUOYE",{exact:true}).first().waitFor()
 if(mode==='otp'){
    await page.locator('input[type=email]').fill(email)
    await page.getByText('Email me a code').click()
    await page.getByPlaceholder('000000').fill('123 456')
    await page.getByText('Verify and continue').click()
    assert.equal(await page.evaluate(()=>window.sent.options.emailRedirectTo),'https://app.unibix.com.ng/auth/callback')
    assert.deepEqual(await page.evaluate(()=>window.checked),{email,type:'email',token:'123456'})
 }else await page.getByText('Continue to UniBix').click()
 if(mode==='changed'){
    await page.getByText(/Your session changed/).waitFor()
    assert.equal(lookups,0)
 }else{
    await page.waitForFunction(()=>window.done)
    assert.equal(lookups,1)
    assert.equal(await page.evaluate(()=>window.restored.email),email)
 }
 console.log('Passed',mode)
 await page.close()
 }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
