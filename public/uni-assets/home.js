'use strict'
const $=q=>document.querySelector(q),main=$('main'),sheet=$('dialog')
const clean=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')

// The regular campus profile flow remains available on the FUOYE host and for
// already verified, unlinked app users. New UniBix login uses an explicit POST.
function accountEntry(label,from='me',unlinked=false){
 const url='/uni/account'+(from==='attempts'?'?from=attempts':'')
 if(location.origin!=='https://app.unibix.com.ng'||unlinked)return '<a class="btn" href="'+url+'">'+label+'</a>'
 return '<form method="post" action="/api/unibix/account-bridge/start"><input type="hidden" name="from" value="'+from+'"><button class="btn" type="submit">'+label+'</button></form>'
}
function read(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}
function store(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{toast('Storage unavailable. Free space and try again.');return false}}
let timeout
function toast(msg){clearTimeout(timeout);$('#toast').textContent=msg;timeout=setTimeout(()=>$('#toast').textContent='',3500)}
const shapes={
 campus:'M2 9l10-5 10 5-10 5zM6 11v6l6 3 6-3v-6M22 9v7',
 chat:'M3 4h18v13H9l-6 4zM8 9h8m-8 4h4',
 shop:'M4 9h16l1 12H3zM8 9V6a4 4 0 0 1 8 0v3',
 gift:'M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8Q3 8 6 4q3-3 6 4Q21 8 18 4q-3-3-6 4',
 target:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 cup:'M6 3h12v5a6 6 0 0 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 2v7m-4 0h8',
 bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0',
 settings:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 home:'M3 10L12 3l9 7v11h-6v-7H9v7H3Z',
 cbt:'M6 5H4v16h16V5h-2M9 3h6v4H9zM8 14l3 3 5-6',
 study:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
 ai:'M10 4Q10 12 2 13q8 1 8 9 1-8 9-9-8-1-9-9ZM19 2v6m-3-3h6',
 me:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 6 0 0 1 16 0Z',
 saved:'M5 3h14v18l-7-5-7 5Z', arrow:'M9 6l6 6-6 6',go:'M4 12h16m-6-6 6 6-6 6',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 fire:'M12 22C1 21 4 10 8 8c-1 4 2 5 2 5s4-4 1-11c10 6 13 19 1 20Z',
 news:'M4 4h16v16H4zM8 8h8m-8 4h8m-8 4h4',close:'M6 6l12 12M18 6 6 18',share:'M12 15V2m-4 4 4-4 4 4M7 10H4v11h16V10h-3'
}
const icon=(k,n=22)=>'<svg aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="'+shapes[k]+'"/></svg>'
const colors=['a','violet','orange','mint']
const badge=(k,i)=>'<span class="badge" style="color:var(--'+colors[i%4]+')">'+icon(k)+'</span>'
function row(href,k,title,sub,i=0,code=''){
 return '<a class="row" href="'+clean(href)+'">'+badge(k,i)+'<span>'+(code?'<b>'+clean(code)+'</b>':'')+clean(title)+'<small>'+clean(sub)+'</small></span>'+icon('arrow',17)+'</a>'
}
const bar=(t,href,label='See all')=>'<div class="bar"><h2>'+t+'</h2>'+(href?'<a href="'+href+'">'+label+icon('arrow',14)+'</a>':'')+'</div>'
const savedKey='uni.guides.1',progressKey='uni.progress.1'
let saved=read(savedKey,[]),days=read(progressKey,{}),guides=null,exams=null,mode='all',pendingInstall,revision=0
const directApp=location.origin==='https://app.unibix.com.ng'
let name=directApp?'':String(read('tbx_user_info',{})?.name||'').trim().split(' ')[0].slice(0,22)
const standalone=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches
const ios=/iPhone|iPod|iPad/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1)
const android=/Android/.test(navigator.userAgent)
const today=(offset=0)=>new Date(Date.now()+3600000-offset*86400000).toISOString().slice(0,10)
function streak(){let n=0,i=days[today()]?.length?0:1;while(days[today(i++)]?.length)n++;return n}
const count=()=>days[today()]?.length||0
const nav=[['home','Home'],['cbt','CBT'],['study','Study'],['campus','Campus'],['me','Me']]
const links=[['#attempts','clock','My attempts'],['/tobix-ai','ai','Ask TobixAI']]
async function displayPass(rev){
 const node=$('#home-pass')
 if(!node||!navigator.onLine)return
 try{
  const r=await fetch('/api/plus',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'summary'}),cache:'no-store',signal:AbortSignal.timeout(8000)})
  if(!r.ok)return
  const a=await r.json()
  if(rev!==revision||!a.level)return
  const title=a.level==='Preview'?'Plus · Free preview':a.level==='Trial'?'Plus · '+a.trialDays+'-day trial':a.level
  const expires=a.expires?'Until '+new Date(a.expires).toLocaleDateString('en-GB',{timeZone:'Africa/Lagos',day:'numeric',month:'short',year:'numeric'}):a.sales?'Daily allowances':'No payment required'
  node.innerHTML='<a class="pass-link" href="/plus">'+badge('cup',2)+'<span><b>UniBix '+clean(title)+'</b><small>'+clean(expires)+' · '+(a.ai==null?'Standard AI limits':clean(a.ai)+' AI credits left')+'</small><strong>See my plan '+icon('go',15)+'</strong></span></a>'
 }catch{}
}
function home(){
 const hour=new Date().getHours(),n=count(),last=read('uni.last',null)
 const pct=Math.min(100,n*100/3)
 main.innerHTML='<div class="eyebrow">'+new Date().toLocaleDateString('en-NG',{weekday:'long',day:'numeric',month:'long'})+' · FUOYE</div><h1 id="greeting">Good '+(hour<12?'morning':hour<17?'afternoon':'evening')+(name?', '+clean(name):'')+'</h1>'+
 '<div id="home-pass"></div><section class="hero"><div class="group"><div><div class="eyebrow">Daily goal</div><h2>'+(n>=3?'Goal reached!':'Study 3 topics')+'</h2><small>In your UniBix reader</small><div class="chip">'+icon('fire',18)+streak()+' day streak</div></div><div class="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="43" stroke="#ffffff22" stroke-width="7" fill="none"/><circle cx="50" cy="50" r="43" pathLength="100" stroke="#70f3ec" stroke-width="7" stroke-linecap="round" stroke-dasharray="100" stroke-dashoffset="'+(100-pct)+'" fill="none"/></svg><div><strong>'+n+'</strong> / 3<small>TOPICS</small></div></div></div><a class="btn" href="'+(last?'#read/'+clean(last.slug):'#study')+'">'+(last?'Continue reading':'Choose a guide')+icon('go',18)+'</a></section>'+
 '<div class="tiles">'+links.map(([url,k,label],i)=>'<a class="tile" href="'+url+'">'+badge(k,i)+label+'</a>').join('')+'</div>'+
 (last?bar('Pick up where you left off')+'<div class="card">'+row('#read/'+last.slug,'study',last.title,'Topic '+(last.index+1),1,last.code)+'</div>':'')+
 bar('CBT practice','#cbt')+'<div class="card" id="papers">'+row('#cbt','cbt','Explore practice tests','Search by department or course')+'</div>'+
 '<div data-features="anonymousTalk marketplace accommodations drops" data-heading="Explore Campus"></div>'+bar('Your study space')+'<div class="card">'+row('#saved','saved','Offline guides',saved.length+' saved on this device',3)+row('/uni/cbt/bookmarks','saved','Saved questions','Revisit bookmarked CBT questions',1)+'</div><div data-features="studyPartners weeklyCbt"></div>'
 if(navigator.onLine){void displayPass(revision);void catalogue('cbt',revision)}
}
async function api(url){const r=await fetch(url,{signal:AbortSignal.timeout(18000)});if(!r.ok)throw Error();return r.json()}
function paper(e,i){return row('/uni/cbt/'+encodeURIComponent(e.id),'cbt',e.title,e.total_questions+' questions · '+e.duration_minutes+' min',i,e.course_code)}
const catalogues=new Map()
function fetchCatalogue(key){
 const existing=catalogues.get(key)
 if(existing&&existing.until>Date.now())return existing.request
 const request=api(key==='cbt'?'/api/exam-practice':'/api/unibix/reader').then(data=>{
   const rows=key==='cbt'?data.exams.filter(e=>!e.is_frozen):data
   if(!Array.isArray(rows))throw Error()
   return rows
 }).catch(error=>{catalogues.delete(key);throw error})
 catalogues.set(key,{request,until:Date.now()+120000})
 return request
}
async function catalogue(key,rev){
 try{
  const rows=await fetchCatalogue(key)
  if(rev!==revision)return
  if(key==='cbt')exams=rows
  else guides=rows
  if($('#papers')&&exams?.length)$('#papers').innerHTML=exams.slice(0,3).map(paper).join('')
  else if($('#search'))filter()
 }catch{if(rev===revision&&$('#results'))$('#results').innerHTML='<p class="pad">Couldn’t load the catalogue. Check your connection.</p><button class="btn" data-do="retry">Try again</button>'}
}
let limit=20
function filter(){
 const q=$('#search').value.toLowerCase().replace(/[\s-]/g,''),test=location.hash==='#cbt'
 const rows=(test?exams:mode==='saved'?saved:guides)
 if(!rows)return
 const matches=rows.filter(g=>(g.title+' '+(g.code||g.course_code||'')).toLowerCase().replace(/[\s-]/g,'').includes(q))
 $('#results').innerHTML=matches.length?matches.slice(0,limit).map((g,i)=>test?paper(g,i):row('#read/'+g.slug,'study',g.title,saved.some(s=>s.slug===g.slug)?'Available offline':'Read guide',i,g.code)).join('')+(matches.length>limit?'<button class="btn" data-do="more">Show more</button>':''):'<p class="pad">'+(mode==='saved'&&!saved.length?'Open a guide and tap Save offline to keep it here.':'No matches. Try a different course.')+'</p>'
}
function library(key){
 const test=key==='cbt'
 mode=key==='saved'?'saved':'all';limit=20
 main.innerHTML='<div class="eyebrow">FUOYE · '+(test?'Practice':'Reading')+'</div><h1>'+(test?'CBT practice':mode==='saved'?'Saved guides':'Study library')+'</h1><input id="search" type="search" aria-label="Find a course" placeholder="Search by title or course code"><div class="bar"><a href="'+(test?'#attempts':'#'+(mode==='saved'?'study':'saved'))+'">'+(test?'Attempts & results':mode==='saved'?'Browse guides':'Offline guides')+'</a><a href="'+(test?'/uni/cbt/bookmarks':'/study-resources')+'">'+(test?'Bookmarks ':'Full catalogue ')+icon('go',16)+'</a></div><div class="card" id="results"><div class="course-loading" role="status">Loading courses…<i></i><i></i><i></i></div></div>'
 if(mode!=='saved')$('#search').insertAdjacentHTML('afterend','<div data-features="'+(test?'weeklyCbt studyPartners':'studyPartners')+'"></div>')
 $('#search').oninput=()=>{limit=20;const discovery=main.querySelector('[data-features]');if(discovery)discovery.hidden=!!$('#search').value.trim();filter()}
 if(mode==='saved')filter();else void catalogue(key,revision)
}
let guide,index
async function reader(slug,rev){
 main.innerHTML='<p>Opening guide…</p>'
 try{
  const cached=saved.find(g=>g.slug===slug)
  // A saved preview is still readable offline; refresh entitlement online after upgrade.
  let g=cached
  if(!cached)g=await api('/api/unibix/reader?slug='+encodeURIComponent(slug))
  else if(cached.limited===true&&navigator.onLine)try{
    const fresh=await api('/api/unibix/reader?slug='+encodeURIComponent(slug))
    if(fresh.slug===slug&&fresh.sections?.length>cached.sections.length)g=fresh
  }catch{}
  if(revision!==rev)return
  if(!g.sections?.length||g.slug!==slug)throw Error()
  guide=g;index=Math.min(read('uni.pos.'+slug,0),g.sections.length-1);chapter()
 }catch{if(rev===revision)main.innerHTML='<h2>Guide unavailable</h2><p>Connect to the internet or choose a saved guide.</p>'+row('#saved','saved','Saved guides','On this device')+'<button class="btn" data-do="retry">Try again</button>'}
}
function chapter(){
 const g=guide,s=g.sections[index],has=saved.some(x=>x.slug===g.slug),done=days[today()]?.includes(g.slug+'/'+index)
 store('uni.pos.'+g.slug,index);store('uni.last',{slug:g.slug,title:g.title,index,code:g.code})
 main.innerHTML='<div class="bar"><a href="#study">← Library</a><button class="link" data-do="save">'+icon('saved',16)+(has?'Remove download':'Save offline')+'</button></div><p class="eyebrow">'+clean(g.code)+' · Topic '+(index+1)+' of '+g.sections.length+(g.limited===true?' · Online preview':'')+'</p><progress value="'+(index+1)+'" max="'+g.sections.length+'"></progress><article class="enter"><h1>'+clean(s.topic)+'</h1><p>'+clean(s.lesson)+'</p>'+(s.detail||[]).map(x=>'<p>'+clean(x)+'</p>').join('')+'<div class="card pad"><b>Worked example</b><p>'+clean(s.example)+'</p></div></article><a class="link" href="/study-resources/guides/'+encodeURIComponent(g.slug)+'">Open full web guide '+icon('go',15)+'</a><button class="btn" data-do="next">'+(done?'Completed · ':'Mark complete · ')+(index+1<g.sections.length||g.limited===true?'Next topic':'Finish')+'</button>'+(index?'<button class="link" data-do="prev">← Previous topic</button>':'')
}
const services={
 studyPartners:['/study-partners','me','Study Partners','Match, invite and study together',1],
 weeklyCbt:['/weekly-cbt','cbt','Weekly CBT challenge','This week’s round and leaderboard',2],
 anonymousTalk:['/talk/anonymous','chat','Anonymous Talk','Post without showing your name',1],
 marketplace:['/marketplace','shop','Marketplace','Browse and sell on campus',3],
 accommodations:['/accommodation','home','Accommodation','Explore hostels and yearly rent',2],
 drops:['/drops','gift','My Drops','Your rewards inbox',3]
}
const paths={
 studyPartners:['Find a study partner','Choose a course and your preferred study time.','Use Find to invite a course mate, or open Groups to join a study room.','After acceptance, open Pairs to chat or suggest a session.'],
 weeklyCbt:['View this week’s round','Check the closing time and round rules.','Start when you have time to finish. Submit to see your result and check the leaderboard.'],
 anonymousTalk:['Open anonymous posts','Read the discussion or write a post.','Other students won’t see your name. Leave out personal details and report harmful posts.'],
 marketplace:['Browse or sell','Open a listing to ask the seller a question.','Selling? Add your item and price, then submit your draft for review. Never share payment details in a listing.'],
 accommodations:['Explore hostels','Compare annual rent, location and room details.','Check availability with Tobix before travelling. A request alone does not reserve a room.'],
 drops:['Check my inbox','Open a gift to check eligibility and expiry.','Follow the claim instructions and check the status in your inbox.']
}
let flags={},lastCheck=0,checking=false,flagsFailed=false
function serviceGuide(key){
 const [url,k,title,sub,i]=services[key], [label,...steps]=paths[key]
 return '<section class="guide">'+row(url,k,title,sub,i)+
 '<details><summary>How it works</summary><ol>'+steps.map(step=>'<li>'+clean(step)+'</li>').join('')+
 '</ol><a class="link" href="'+url+'">'+label+icon('go',17)+'</a></details></section>'
}
function fillServices(){
 for(const slot of document.querySelectorAll('[data-features]')){
   const keys=slot.dataset.features.split(' ').filter(key=>flags[key]===true&&Object.hasOwn(services,key))
   const tag=keys.join(' ')+(flagsFailed?'!':'')
   if(slot.dataset.shown===tag)continue
   slot.dataset.shown=tag
   const title=slot.dataset.heading
   const rows=title==='Explore Campus'&&keys.length?row('#campus','campus','Campus services',keys.map(k=>services[k][2]).join(' · ')):keys.map(key=>(title&&title!=='Explore Campus'?serviceGuide(key):row(...services[key]))+(key==='accommodations'?row('/accommodation/roommate','me','Roommates','Find a compatible roommate',1):'')).join('')
   slot.innerHTML=rows?(title?bar(title):'')+'<div class="card">'+rows+'</div>':''
 }
 const retry=$('#service-retry')
 if(retry)retry.hidden=!flagsFailed||!navigator.onLine
}
async function refreshFlags(force=false){
 if(checking||document.hidden||!navigator.onLine||(!force&&Date.now()-lastCheck<60000))return
 checking=true
 try{
   const result=(await api('/api/unibix/features')).features
   if(!result)throw Error()
   flags=navigator.onLine?result:{};flagsFailed=false
 }catch{flags={};flagsFailed=true}
 finally{checking=false;lastCheck=Date.now();fillServices()}
}
function campus(){
 main.innerHTML='<div class="eyebrow">FUOYE · Student life</div><h1>Campus</h1>'+
 '<a class="campus-lead" href="/news">'+badge('news',0)+'<div><b>Campus news</b><small>Read the latest announcements</small></div>'+icon('arrow',17)+'</a>'+
 '<div class="card">'+row('/talk','chat','Talk to Tobix','Join student discussions',1)+'</div>'+
 '<div data-features="studyPartners weeklyCbt" data-heading="Study together"></div>'+
 '<div data-features="anonymousTalk drops" data-heading="Community"></div>'+
 '<div data-features="accommodations marketplace" data-heading="Housing &amp; trade"></div>'+
 '<button id="service-retry" hidden class="retry-campus" data-do="features">Couldn’t load campus services. Try again</button>'+
 bar('Study help')+'<div class="card">'+row('/tobix-ai','ai','TobixAI','Ask about a topic or an exam',2)+'</div>'
}
function fold(k,title,label,body,i=0){
 return '<details><summary class="row">'+badge(k,i)+'<span>'+clean(title)+'<small>'+clean(label)+'</small></span>'+icon('arrow',17)+'</summary><div class="inside">'+body+'</div></details>'
}
function profile(data,state){
 const student=data?.student,attempts=data?.attempts||[]
 const records=new Map()
 for(const [date,entries] of Object.entries(days))if(entries.length)records.set(date,entries.length)
 for(const a of attempts)records.set(a.day,(records.get(a.day)||0)+1)
 const history=[...records.keys()].sort()
 let best=0,run=0,prev=0,current=0
 for(const date of history){
   const day=Date.parse(date)
   run=day-prev===86400000?run+1:1
   best=Math.max(best,run);prev=day
 }
 let offset=records.has(today())?0:1
 while(records.has(today(offset++)))current++
 const answered=attempts.reduce((n,a)=>n+a.answered,0)
 const minutes=Math.round(attempts.reduce((n,a)=>n+a.seconds,0)/60)
 const graded=attempts.filter(a=>a.total>0&&Number.isFinite(a.correct))
 const average=graded.length?Math.round(graded.reduce((n,a)=>n+a.correct/a.total,0)*100/graded.length)+'%':'—'
 const topics=new Set(Object.values(days).flat()).size
 const badges=[
  ['First Step','Complete a CBT',attempts.length,1],
  ['Rising Star','Answer 100 questions',answered,100],
  ['Dedicated Scholar','Study 7 days in a row',best,7],
  ['Consistency King','Study 30 days in a row',best,30],
  ['Exam Master','Answer 1,000 questions',answered,1000],
  ['Perfectionist','Score 100% on at least 10 questions',Number(graded.some(a=>a.total>=10&&a.correct===a.total)),1],
  ['Bookworm','Complete 20 different topics',topics,20]]
 const week=Array.from({length:7},(_,i)=>today(6-i)).map(d=>'<span><small>'+new Date(d+'T12:00:00Z').toLocaleDateString('en',{weekday:'narrow',timeZone:'UTC'})+'</small><b class="'+(records.has(d)?'hit':'')+'">'+d.slice(-2)+'</b></span>').join('')
 const full=student?.name||'My learning'
 const initials=full.split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase()
 const identity=student?[student.faculty,student.level&&String(student.level).replace(/ level$/i,'')+' Level','FUOYE'].filter(Boolean).join(' · '):'UniBix · FUOYE'
 const metrics=[['fire',current+'d','Streak'],['cbt',student?attempts.length:'—','CBTs'],['target',average,'Average']]
 const line=(title,sub,value)=>'<div class="line"><span>'+clean(title)+'<small>'+clean(sub)+'</small></span><b>'+clean(value)+'</b></div>'
 const access=state==='offline'?'Offline · Showing local reading only':state==='error'?'Account unavailable':state==='loading'?'Checking your account…':''
 main.innerHTML='<section class="hero identity"><div class="bio"><strong>'+(student?clean(initials):icon('me',27))+'</strong><div><small>'+clean(identity)+'</small><h1>'+clean(full)+'</h1></div></div>'+
 (access?'<small role="status">'+access+'</small>':student?'':accountEntry(data?.unlinked?'Link your student profile':'Continue with TobixFUOYE','me',!!data?.unlinked))+
 '<div class="metrics">'+metrics.map(([k,v,l])=>'<div>'+icon(k,18)+'<b>'+v+'</b><small>'+l+'</small></div>').join('')+'</div></section>'+
 (state==='error'?'<button class="link" data-do="retry">Retry account</button>':'')+
 (data?.centre?'<div class="card">'+row('/plus','target','UniBix Plus','Access, credits and payments')+'</div>':'')+
 '<div class="eyebrow">My learning</div><div class="card">'+
 fold('target','Study progress',student?answered+' answered · '+minutes+' min in CBT':topics+' topics on this device',
 '<b>Last seven days</b><div class="week">'+week+'</div>'+line('Longest streak','Study days in a row',best)+line('Topics read','On this device',topics)+
 (student?line('Questions answered','Online practice',answered)+line('CBT time','Completed attempts',minutes+' min'):'')+
 '<small>Reading activity is local to this browser. Signed-in statistics include up to 1,000 recent completed classic CBTs.</small>')+
 fold('clock','Recent attempts',attempts[0]?.title||'Exam history and results',attempts.slice(0,5).map(a=>line(a.title,a.day,a.correct+'/'+a.total)).join('')+'<a class="link" href="#attempts">All attempts and results →</a>',1)+
 fold('saved','Bookmarks','Questions and saved guides','<a class="link" href="/uni/cbt/bookmarks">Bookmarked questions →</a><a class="link" href="#saved">Offline guides · '+saved.length+' →</a>',2)+
 fold('cup','Achievements',badges.filter(b=>b[2]>=b[3]).length+' of 7 unlocked',badges.map(([title,desc,n,goal])=>line(title,desc,n>=goal?'✓ Earned':n+'/'+goal)).join(''),3)+
 fold('news','Activity history',history.length+(history.length===1?' active day':' active days'),history.reverse().slice(0,60).map(d=>line(d,'Topics and CBTs',records.get(d))).join('')||'Complete a topic or CBT to start your history.')+
 '</div>'+
 '<div class="eyebrow">Account</div><div data-features="drops"></div><div class="card">'+row('/notification-preferences','bell','Study notifications','Manage email updates',1)+row('/review-support','chat','Review & support','Send feedback or get help',3)+row('#settings','settings','Settings','Profile, downloads and sign out')+'</div>'
 fillServices()
}
async function me(rev){
 if(!navigator.onLine)return profile(null,'offline')
 profile(null,'loading')
 try{
   const data=await api('/api/unibix/student')
   if(rev===revision){if(directApp)loadIdentity(data.student);profile(data,'ready')}
 }catch{if(rev===revision)profile(null,'error')}
}
function settings(){
 main.innerHTML='<a class="link" href="#me">← Back to Me</a><h1>Settings</h1><div class="card">'+
 row('/uni/account?edit=1','me','Student account','Sign in or edit your profile')+
 row('/notification-preferences','bell','Notifications','Email preferences',1)+row('#saved','saved','Downloads',saved.length+' guides',3)+
 '<button class="row" data-do="clear">'+badge('study',2)+'<span>Clear local study data<small>Remove downloads and local reading progress</small></span></button></div>'+
 '<p class="desc">Saved guides and reading activity stay on this device after sign-out. Clear them first if you share this phone.</p>'+
 '<button class="btn logout" data-do="logout">Sign out</button>'
}
async function logout(button){
 if(!confirm(location.origin==='https://app.unibix.com.ng'?'Sign out of UniBix on this browser? Your separate TobixFUOYE session will stay signed in.':'Sign out of UniBix and TobixFUOYE in this browser?'))return
 button.disabled=true
 try{
   const r=await fetch('/api/unibix/student',{method:'DELETE',headers:{'X-UniBix-Action':'logout'}})
   if(!r.ok)throw Error()
   try{for(const k of ['tbx_user_info','tbx_user_email','tbx_sessions'])localStorage.removeItem(k)}catch{}
   location.hash='me';location.reload()
 }catch{button.disabled=false;toast('Could not sign out. Check your connection and try again.')}
}
async function attempts(rev){
 main.innerHTML='<a class="link" href="#cbt">← CBT practice</a><h1>Attempts & results</h1><div id="history"><p class="pad">Checking your attempts…</p></div>'
 try{
   const res=await fetch('/api/exam-practice/history',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',cache:'no-store',signal:AbortSignal.timeout(18000)})
   const data=await res.json()
   if(rev!==revision)return
   const panel=$('#history')
   if(res.status===401){
     panel.innerHTML=accountEntry('Sign in to view your attempts','attempts')
     return
   }
   if(!res.ok||!Array.isArray(data.attempts))throw Error()
   panel.innerHTML=data.attempts.length?'<div class="card">'+data.attempts.map(a=>{
     const live=a.status==='in_progress'
     const date=new Date(a.startedAt).toLocaleDateString('en-NG',{day:'numeric',month:'short',year:'numeric'})
     if(!a.available)return '<div class="pad">'+clean(a.examTitle)+'<small>'+clean(a.unavailableReason||'Currently unavailable')+'</small></div>'
     return row('/uni/cbt/'+encodeURIComponent(a.examId)+'?attempt='+encodeURIComponent(a.attemptId),live?'clock':'cbt',a.examTitle,date+' · '+(live?'Resume attempt':(a.percentage==null?'':a.percentage+'% · ')+'Review result'),live?2:0)
   }).join('')+'</div>':row('#cbt','cbt','Start your first CBT','Your results will appear here.')
 }catch{
   if(rev===revision)$('#history').innerHTML='<p class="pad">Couldn’t load your attempts. Check your connection.</p><button class="btn" data-do="retry">Try again</button>'
 }
}
function loadIdentity(student){
 name=String(student?.name||'').trim().split(/\s+/)[0].slice(0,22)
 $('#avatar').textContent=name?name.slice(0,2).toUpperCase():'Me'
 const greeting=$('#greeting')
 if(greeting){
   const hour=new Date().getHours()
   greeting.textContent='Good '+(hour<12?'morning':hour<17?'afternoon':'evening')+(name?', '+name:'')
 }
}
async function welcome(){
 if(!directApp||!navigator.onLine||location.hash==='#install'||location.hash==='#me')return
 const start=location.href
 try{
   const r=await fetch('/api/unibix/student?view=welcome',{cache:'no-store',signal:AbortSignal.timeout(7000)})
   if(!r.ok)return
   const data=await r.json()
   if(data.student){loadIdentity(data.student);return}
   if(data.student!==null||!navigator.onLine||location.href!==start||sheet.open||document.querySelector('input:focus,textarea:focus'))return
   try{if(sessionStorage.getItem('uni.guest')==='yes')return}catch{}
   sheet.innerHTML='<div class="welcome"><img src="/uni-assets/icon-180.png" alt="" width="58" height="58"><div class="eyebrow">UNIBIX · FUOYE</div>'+
     '<h2 id="sheet-title">'+(data.unlinked?'Connect your profile':'Welcome to UniBix')+'</h2>'+
     '<p>Use your TobixFUOYE account to load your profile, CBT results and study history.</p>'+
     accountEntry('Continue with TobixFUOYE '+icon('go',17))+
     '<button class="link" data-do="close">Continue as guest</button></div>'
   sheet.addEventListener('close',()=>{try{sessionStorage.setItem('uni.guest','yes')}catch{}},{once:true})
   sheet.showModal()
 }catch{/* Leave the offline reader and anonymous browsing available. */}
}
function render(){
 revision++;window.scrollTo(0,0)
 const [key,slug]=location.hash.slice(1).split('/')
 const active=key==='attempts'?'cbt':key==='settings'?'me':key==='saved'?'saved':key==='read'?'study':nav.some(([id])=>id===key)?key:'home'
 $('nav').innerHTML=nav.map(([id,t])=>'<a '+((active==='saved'?'study':active)===id?'aria-current="page"':'')+' href="#'+id+'">'+icon(id)+t+'</a>').join('')
 main.classList.remove('enter');void main.offsetWidth;main.classList.add('enter')
 if(key==='read'&&slug)void reader(slug,revision)
 else if(active==='home')home()
 else if(key==='attempts')void attempts(revision)
 else if(key==='settings')settings()
 else if(active==='me')void me(revision)
 else if(active==='campus')campus()
 else library(active)
 fillServices()
 void refreshFlags()
}
function network(){$('#status').textContent=navigator.onLine?'':'You’re offline. Open Saved for downloaded guides.'}
const desktopOS=ios||android?'':/Windows/.test(navigator.userAgent)?'Windows':/Macintosh/.test(navigator.userAgent)?'Mac':''
function desktopSteps(){
 const mac=desktopOS==='Mac'
 const edge=/Edg\//.test(navigator.userAgent)
 const chromium=edge||/Chrome\//.test(navigator.userAgent)
 const steps=chromium?
   ['Look for the install icon in the address bar.',edge?'Or open <b>… → Apps → Install this site as an app</b>.':'Or open <b>⋮ → Cast, save and share → Install page as app</b>.','Select <b>Install</b> to open UniBix in its own window.']:
   mac?['Open this page in <b>Safari</b> on macOS Sonoma or later.','Choose <b>File → Add to Dock</b>.','Keep the name UniBix and click <b>Add</b>.']:
   ['Open this page in <b>Microsoft Edge</b>.','Choose <b>… → Apps → Install this site as an app</b>.','Select <b>Install</b>.']
 return '<p class="pad">Launch UniBix from your '+(mac?'Dock':'Start menu')+'.</p><ol>'+steps.map(step=>'<li>'+step+'</li>').join('')+'</ol><small>You can also keep studying in this browser. Downloads stay in the browser and site where you saved them.</small>'
}
async function install(event){
 if(pendingInstall&&!ios&&event?.isTrusted){
   const prompt=pendingInstall
   pendingInstall=null
   try{await prompt.prompt();return}catch{/* Fall back to browser instructions. */}
 }
 sheet.innerHTML='<div class="group"><h2 id="sheet-title">Install UniBix</h2><button aria-label="Close" class="link" data-do="close">'+icon('close')+'</button></div>'+(desktopOS?desktopSteps():ios?'<ol><li>Open this page in Safari.</li><li>Tap Share '+icon('share',16)+' and choose <b>Add to Home Screen</b>. Check More if needed.</li><li>Enable <b>Open as Web App</b> if shown, then tap <b>Add</b>.</li></ol>':'<p class="pad">In your browser menu, choose Install app or Add to Home screen if available.</p>'+(android?'<a class="btn" href="/unibix">Get the Android APK</a>':''))+'<button class="btn" data-do="close">Continue studying</button>'
 sheet.showModal()
}
let checkingChapter
async function continuePreview(){
 const rev=revision,slug=guide.slug,position=index
 if(checkingChapter===rev)return
 if(!navigator.onLine){toast('Reconnect to check access to more chapters. Your saved chapters remain available.');return}
 checkingChapter=rev
 try{
  const fresh=await api('/api/unibix/reader?slug='+encodeURIComponent(slug))
  if(revision!==rev||guide?.slug!==slug||index!==position)return
  if(fresh.slug!==slug||!fresh.sections?.length)throw Error()
  if(fresh.sections.length>position+1){guide=fresh;index=position+1;chapter();scrollTo(0,0);return}
  if(fresh.limited!==true){toast('You have finished the available chapters.');return}
  const {openLimitPrompt}=await import('/uni-assets/limit-prompt.js')
  if(revision!==rev||guide?.slug!==slug||index!==position)return
  if(!await openLimitPrompt('study',()=>revision===rev&&guide?.slug===slug&&index===position,fresh.sections.length)&&revision===rev&&!document.getElementById('unibix-limit-notice'))toast('Online preview complete. View your plan to continue.')
 }catch{if(revision===rev)toast('Couldn’t confirm chapter access. Reconnect and retry.')}
 finally{if(checkingChapter===rev)checkingChapter=undefined}
}
document.addEventListener('click',e=>{
 const link=e.target.closest('a')
 if(link&&!navigator.onLine&&link.getAttribute('href').startsWith('/')){e.preventDefault();toast('Connect to use this feature.');return}
 if(link&&link.getAttribute('href')?.startsWith('/')){
   try{sessionStorage.setItem('uni.return',location.hash||'#home')}catch{}
 }
 switch(e.target.closest('button')?.dataset.do){
 case 'close':sheet.close();break
 case 'more':limit+=20;filter();break
 case 'features':void refreshFlags(true);break
 case 'retry':render();break
 case 'logout':void logout(e.target.closest('button'));break
 case 'clear':if(confirm('Remove all downloaded guides and local reading progress?')){for(const k of Object.keys(localStorage))if(k.startsWith('uni.pos.')||[savedKey,progressKey,'uni.last'].includes(k))localStorage.removeItem(k);saved=[];days={};render()}break
 case 'save':{
 const has=saved.some(x=>x.slug===guide.slug)
 const next=has?saved.filter(x=>x.slug!==guide.slug):[guide,...saved]
 if(store(savedKey,next)){saved=next;chapter();toast(has?'Removed from saved guides':'Guide saved on this device')}break}
 case 'next':{
 const key=today(),next={...days,[key]:[...new Set([...(days[key]||[]),guide.slug+'/'+index])]}
 if(store(progressKey,next))days=next
 if(index+1<guide.sections.length){index++;chapter();scrollTo(0,0)}else if(guide.limited===true){void continuePreview()}else{localStorage.removeItem('uni.last');location.hash='home';toast('Guide complete!')}break}
 case 'prev':index--;chapter();scrollTo(0,0);break
 }
})
if(directApp&&android){
 document.querySelector('nav').hidden=true
 $('#install').hidden=true
 $('#avatar').hidden=true
 $('header a').href='https://unibix.com.ng/'
 main.innerHTML='<section class="hero"><div class="eyebrow">Android</div><h1>Get UniBix for Android</h1><p>Practise CBT, download study packs and sign in with your TobixFUOYE account.</p><a class="btn" href="https://tobixfuoye.com.ng/unibix">Get the official Android APK</a></section>'
}else{
$('#avatar').textContent=name?name.slice(0,2).toUpperCase():'Me'
if(desktopOS)$('#install').textContent='Install on '+desktopOS
$('#install').hidden=standalone();$('#install').onclick=install
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pendingInstall=e})
window.addEventListener('appinstalled',()=>{$('#install').hidden=true})
window.addEventListener('hashchange',render)
window.addEventListener('offline',network);window.addEventListener('online',()=>{network();render()})
if('serviceWorker'in navigator)navigator.serviceWorker.register('/uni-sw.js',{scope:location.origin==='https://app.unibix.com.ng'?'/':'/uni'}).catch(()=>toast('Offline launch unavailable in this browser.'))
network();render()
void welcome()
if(location.hash==='#install'&&!standalone())install()
setInterval(()=>void refreshFlags(),60000)
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden){
   flags={};fillServices();void refreshFlags(true)
   if(['#me','#attempts'].includes(location.hash))render()
 }
})
window.addEventListener('pageshow',e=>{if(e.persisted){flags={};if(location.hash!=='#cbt')render();else {fillServices();void catalogue('cbt',revision)}void refreshFlags(true)}})
window.addEventListener('offline',()=>{flags={};lastCheck=0;fillServices();if(['#me','#attempts'].includes(location.hash))render()})

}
