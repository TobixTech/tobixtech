const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const html=require('node:fs').readFileSync('app/uni/route.ts','utf8').split('`')[1]
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
 try{
 for(const mode of ['guest','student','failure','legacy','install','android']){
  const p=await browser.newPage({userAgent:mode==='android'?'Android Chrome':undefined,viewport:{width:mode==='guest'?320:1280,height:760},serviceWorkers:'block'})
  p.setDefaultTimeout(4000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>{
    const path=new URL(r.request().url()).pathname
    if(path==='/'||path==='/uni')return r.fulfill({body:html,contentType:'text/html'})
    if(/^\/uni-assets\/(home\.(css|js)|icon-180.png)$/.test(path))return r.fulfill({path:'public'+path})
    if(path==='/api/unibix/student')return r.fulfill({status:mode==='failure'?503:200,json:{student:mode==='student'?{name:'Ada Example'}:null}})
    return r.fulfill({json:{features:{},exams:[]}})
  })
  await p.goto(mode==='legacy'?'https://tobixfuoye.com.ng/uni':'https://app.unibix.com.ng/'+(mode==='install'?'#install':''))
  if(mode==='guest'){
    await p.locator('.welcome').waitFor()
    assert.equal(await p.locator('.welcome a').getAttribute('href'),'/uni/account')
    assert(await p.locator('dialog').evaluate(d=>d.scrollWidth<=d.clientWidth))
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/UniBix-Sign-In.png',animations:'disabled'})
    await p.getByText('Continue as guest').click()
    await p.waitForFunction(()=>sessionStorage.getItem('uni.guest')==='yes')
    await p.reload()
  }
  if(mode==='android')assert.equal(await p.locator('main .btn').getAttribute('href'),'https://tobixfuoye.com.ng/unibix')
  if(mode==='student')await p.getByText(/Good .+, Ada/).waitFor()
  if(mode==='install')await p.locator('dialog[open]').waitFor()
  await p.waitForLoadState('networkidle')
  assert.equal(await p.locator('.welcome:visible').count(),0)
  assert.deepEqual(errors,[])
  console.log('passed',mode)
  await p.close()
 }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
