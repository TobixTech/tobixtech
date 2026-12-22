// Run with Playwright and Chromium. No live network access or production flags.
const {chromium}=require("playwright")
const {readFileSync:read}=require("node:fs")
const assert=require("node:assert/strict")
const html=read("app/uni/route.ts","utf8").split("`")[1]
const services={studyPartners:'/study-partners',weeklyCbt:'/weekly-cbt',anonymousTalk:'/talk/anonymous',marketplace:'/marketplace',accommodations:'/accommodation',drops:'/drops'}
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--disable-dev-shm-usage']})
 try{
 for(const width of [320,390,960,1280]){
  const direct=process.env.TEST_UNIBIX_DOMAIN==="1"
  const origin=direct?"https://app.unibix.com.ng":"https://example.test"
  const userAgent=width===960?'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.0 Safari/605.1.15':width===1280?'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/135.0 Edg/135.0':undefined
  const p=await browser.newPage({userAgent,viewport:{width,height:844},serviceWorkers:'block'})
  let features={}
  const errors=[]
  p.on('pageerror',x=>errors.push(x.message))
  await p.route('**/*',route=>{
    const path=new URL(route.request().url()).pathname
    if(path==='/api/plus')return route.fulfill({json:{level:'Preview',sales:false,sets:null,ai:7}})
    if(path==='/uni'||direct&&path==='/')return route.fulfill({body:html,contentType:'text/html'})
    if(/^\/uni-assets\/(home\.(js|css)|icon-180.png)$/.test(path))return route.fulfill({path:'public'+path})
    if(path==='/api/unibix/features')return features?route.fulfill({json:{features}}):route.fulfill({status:503})
    return route.fulfill({json:path==='/api/exam-practice'?{exams:[]}:[]})
  })
  await p.goto(origin+(direct?"/#campus":"/uni#campus"))
  const refresh=()=>p.evaluate(()=>refreshFlags(true))
  await p.waitForFunction(()=>!checking)
  const guides=p.locator('.guide')
  assert.equal(await guides.count(),0)
  for(const [key,href] of Object.entries(services)){
   features={[key]:true};await refresh()
   assert.equal(await guides.count(),1)
   assert.equal(await guides.locator('a').first().getAttribute('href'),href)
   await guides.locator('summary').click()
   assert.equal(await guides.locator('ol').isVisible(),true)
   assert.equal(await guides.locator('a').last().getAttribute('href'),href)
  }
  features=Object.fromEntries(Object.keys(services).map(k=>[k,true]));await refresh()
  assert.equal(await guides.count(),6)
  await guides.first().locator('summary').click()
  await refresh()
  assert(await guides.first().locator('ol').isVisible())
  await p.evaluate(()=>scrollTo(0,0))
  if(width>=960){
    assert.equal(await p.locator('nav').evaluate(el=>getComputedStyle(el).position),'sticky')
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/UniBix-'+width+'.png',animations:'disabled'})
    await p.getByText(width===960?'Install on Mac':'Install on Windows').click()
    await p.locator('dialog[open]').waitFor({timeout:3000})
    assert.match(await p.locator('dialog').innerText(),width===960?/Add to Dock/:/Start menu/)
    await p.keyboard.press('Escape')
  }
  if(width===390&&process.env.SHOTS){for(const colorScheme of ["light","dark"]){await p.emulateMedia({colorScheme});await p.screenshot({path:process.env.SHOTS+"/Campus-"+colorScheme+".png",animations:"disabled"})}}
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  features=null;await refresh()
  assert.equal(await guides.count(),0)
  features={studyPartners:true};await p.locator('#service-retry').click()
  await guides.first().waitFor()
  for(const screen of ['study','cbt','home']){
    await p.locator('nav a[href="#'+screen+'"]').click()
    await p.locator('a[href="/study-partners"]').first().waitFor()
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  await p.locator('#home-pass a').waitFor()
  assert.match(await p.locator('#home-pass').innerText(),/Free preview/)
  if(width>=960){
    assert.equal(await p.locator('nav').evaluate(el=>getComputedStyle(el).position),'sticky')
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/UniBix-'+width+'.png',animations:'disabled'})
    await p.getByText(width===960?'Install on Mac':'Install on Windows').click()
    await p.locator('dialog[open]').waitFor({timeout:3000})
    assert.match(await p.locator('dialog').innerText(),width===960?/Add to Dock/:/Start menu/)
    await p.keyboard.press('Escape')
  }
  if(width===390&&process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/UniBix-Home.png',animations:'disabled'})
  assert.equal(new URL(p.url()).origin,origin)
  assert.equal(await p.locator('#home-pass a').evaluate(el=>el.href),origin+'/plus')
  assert.deepEqual(errors,[])
  console.log(width,"six individual flags, combined, paused, retry and navigation passed")
  await p.close()
 }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
