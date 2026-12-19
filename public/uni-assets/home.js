'use strict'
const $=q=>document.querySelector(q),main=$('main'),sheet=$('dialog')
const clean=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
function read(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}
function store(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{toast('Storage unavailable. Free space and try again.');return false}}
let timeout
function toast(msg){clearTimeout(timeout);$('#toast').textContent=msg;timeout=setTimeout(()=>$('#toast').textContent='',3500)}
const shapes={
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
let saved=read(savedKey,[]),days=read(progressKey,{}),guides=null,exams=null,partners=false,mode='all',pendingInstall,revision=0
const account=read('tbx_user_info',{}),name=String(account.name||'').trim().split(' ')[0].slice(0,22)
const standalone=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches
const ios=/iPhone|iPod|iPad/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1)
const android=/Android/.test(navigator.userAgent)
const today=(offset=0)=>new Date(Date.now()+3600000-offset*86400000).toISOString().slice(0,10)
function streak(){let n=0,i=days[today()]?.length?0:1;while(days[today(i++)]?.length)n++;return n}
const count=()=>days[today()]?.length||0
const nav=[['home','Home'],['cbt','CBT'],['study','Study'],['saved','Saved'],['me','Me']]
const links=[['#cbt','cbt','Practise'],['#study','study','Library'],['/tobix-ai','ai','TobixAI'],['/news','news','Campus']]
function home(){
 const hour=new Date().getHours(),n=count(),last=read('uni.last',null)
 const pct=Math.min(100,n*100/3)
 main.innerHTML='<div class="eyebrow">'+new Date().toLocaleDateString('en-NG',{weekday:'long',day:'numeric',month:'long'})+' · FUOYE</div><h1>Good '+(hour<12?'morning':hour<17?'afternoon':'evening')+(name?', '+clean(name):'')+'</h1>'+
 '<section class="hero"><div class="group"><div><div class="eyebrow">Daily goal</div><h2>'+(n>=3?'Goal reached!':'Study 3 topics')+'</h2><small>In your UniBix reader</small><div class="chip">'+icon('fire',18)+streak()+' day streak</div></div><div class="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="43" stroke="#ffffff22" stroke-width="7" fill="none"/><circle cx="50" cy="50" r="43" pathLength="100" stroke="#70f3ec" stroke-width="7" stroke-linecap="round" stroke-dasharray="100" stroke-dashoffset="'+(100-pct)+'" fill="none"/></svg><div><strong>'+n+'</strong> / 3<small>TOPICS</small></div></div></div><a class="btn" href="'+(last?'#read/'+clean(last.slug):'#study')+'">'+(last?'Continue reading':'Choose a guide')+icon('go',18)+'</a></section>'+
 '<div class="tiles">'+links.map(([url,k,label],i)=>'<a class="tile" href="'+url+'">'+badge(k,i)+label+'</a>').join('')+'</div>'+
 (last?bar('Pick up where you left off')+'<div class="card">'+row('#read/'+last.slug,'study',last.title,'Topic '+(last.index+1),1,last.code)+'</div>':'')+
 bar('CBT practice','#cbt')+'<div class="card" id="papers">'+row('/exam-practice','cbt','Explore practice tests','Search by department or course')+'</div>'+
 bar('Your study space')+'<div class="card">'+row('#saved','saved','Offline guides',saved.length+' saved on this device',3)+row('/exam-practice/attempts','clock','My attempts','Resume or review your results',1)+(partners?row('/study-partners','me','Study Partners','Meet course mates',2):'')+'</div>'
 if(navigator.onLine)void catalogue('cbt',revision)
}
async function api(url){const r=await fetch(url,{signal:AbortSignal.timeout(18000)});if(!r.ok)throw Error();return r.json()}
function paper(e,i){return row('/exam-practice/exams/'+encodeURIComponent(e.id),'cbt',e.title,e.total_questions+' questions · '+e.duration_minutes+' min',i,e.course_code)}
async function catalogue(key,rev){
 try{
  if(key==='cbt'&&!exams)exams=(await api('/api/exam-practice')).exams.filter(e=>!e.is_frozen)
  if(key==='study'&&!guides)guides=await api('/api/unibix/reader')
  if(rev!==revision)return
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
 main.innerHTML='<div class="eyebrow">FUOYE · '+(test?'Practice':'Reading')+'</div><h1>'+(test?'CBT practice':mode==='saved'?'Saved guides':'Study library')+'</h1><input id="search" type="search" aria-label="Find a course" placeholder="Search by title or course code"><div class="bar"><a href="'+(test?'/exam-practice/attempts':'#'+(mode==='saved'?'study':'saved'))+'">'+(test?'Attempts & results':mode==='saved'?'Browse guides':'Offline guides')+'</a><a href="'+(test?'/exam-practice':'/study-resources')+'">Full catalogue '+icon('go',16)+'</a></div><div class="card" id="results"><p class="pad">Loading courses…</p></div>'
 $('#search').oninput=()=>{limit=20;filter()}
 if(mode==='saved')filter();else void catalogue(key,revision)
}
let guide,index
async function reader(slug,rev){
 main.innerHTML='<p>Opening guide…</p>'
 try{
  const g=saved.find(g=>g.slug===slug)||await api('/api/unibix/reader?slug='+encodeURIComponent(slug))
  if(revision!==rev)return
  if(!g.sections?.length||g.slug!==slug)throw Error()
  guide=g;index=Math.min(read('uni.pos.'+slug,0),g.sections.length-1);chapter()
 }catch{if(rev===revision)main.innerHTML='<h2>Guide unavailable</h2><p>Connect to the internet or choose a saved guide.</p>'+row('#saved','saved','Saved guides','On this device')+'<button class="btn" data-do="retry">Try again</button>'}
}
function chapter(){
 const g=guide,s=g.sections[index],has=saved.some(x=>x.slug===g.slug),done=days[today()]?.includes(g.slug+'/'+index)
 store('uni.pos.'+g.slug,index);store('uni.last',{slug:g.slug,title:g.title,index,code:g.code})
 main.innerHTML='<div class="bar"><a href="#study">← Library</a><button class="link" data-do="save">'+icon('saved',16)+(has?'Remove download':'Save offline')+'</button></div><p class="eyebrow">'+clean(g.code)+' · Topic '+(index+1)+' of '+g.sections.length+'</p><progress value="'+(index+1)+'" max="'+g.sections.length+'"></progress><article class="enter"><h1>'+clean(s.topic)+'</h1><p>'+clean(s.lesson)+'</p>'+(s.detail||[]).map(x=>'<p>'+clean(x)+'</p>').join('')+'<div class="card pad"><b>Worked example</b><p>'+clean(s.example)+'</p></div></article><a class="link" href="/study-resources/guides/'+encodeURIComponent(g.slug)+'">Open full web guide '+icon('go',15)+'</a><button class="btn" data-do="next">'+(done?'Completed · ':'Mark complete · ')+(index+1<g.sections.length?'Next topic':'Finish')+'</button>'+(index?'<button class="link" data-do="prev">← Previous topic</button>':'')
}
function render(){
 revision++;window.scrollTo(0,0)
 const [key,slug]=location.hash.slice(1).split('/')
 const active=key==='read'?'study':nav.some(([id])=>id===key)?key:'home'
 $('nav').innerHTML=nav.map(([id,t])=>'<a '+(active===id?'aria-current="page"':'')+' href="#'+id+'">'+icon(id)+t+'</a>').join('')
 main.classList.remove('enter');void main.offsetWidth;main.classList.add('enter')
 if(key==='read'&&slug)void reader(slug,revision)
 else if(active==='home')home()
 else if(active==='me')main.innerHTML='<div class="eyebrow">My space · FUOYE</div><h1>'+clean(name||'My learning')+'</h1><div class="card">'+row('#study','fire',streak()+' day streak',count()+' topics completed today',2)+row('#saved','saved','Saved guides',saved.length+' offline guides',3)+row('/exam-practice/bookmarks','study','Bookmarks','Questions saved on your account',1)+row('/exam-practice/attempts','clock','Exam history','Sign in or review attempts')+'</div><p class="desc">Reading streaks, progress and saved guides stay in this browser on this device. Anyone using it can see them.</p><button class="link" data-do="clear">Clear local study data</button>'
 else library(active)
}
function network(){$('#status').textContent=navigator.onLine?'':'You’re offline. Open Saved for downloaded guides.'}
function install(){
 if(pendingInstall&&!ios){pendingInstall.prompt();pendingInstall=null;return}
 sheet.innerHTML='<div class="group"><h2 id="sheet-title">Install UniBix</h2><button aria-label="Close" class="link" data-do="close">'+icon('close')+'</button></div>'+(ios?'<ol><li>Open this page in Safari.</li><li>Tap Share '+icon('share',16)+' and choose <b>Add to Home Screen</b>. Check More if needed.</li><li>Enable <b>Open as Web App</b> if shown, then tap <b>Add</b>.</li></ol>':'<p class="pad">In your browser menu, choose Install app or Add to Home screen if available.</p>'+(android?'<a class="btn" href="/unibix">Get the Android APK</a>':''))+'<button class="btn" data-do="close">Continue studying</button>'
 sheet.showModal()
}
document.addEventListener('click',e=>{
 const link=e.target.closest('a')
 if(link&&!navigator.onLine&&link.getAttribute('href').startsWith('/')){e.preventDefault();toast('Connect to use this feature.');return}
 switch(e.target.closest('button')?.dataset.do){
 case 'close':sheet.close();break
 case 'more':limit+=20;filter();break
 case 'retry':render();break
 case 'clear':if(confirm('Remove all downloaded guides and local reading progress?')){for(const k of Object.keys(localStorage))if(k.startsWith('uni.pos.')||[savedKey,progressKey,'uni.last'].includes(k))localStorage.removeItem(k);saved=[];days={};render()}break
 case 'save':{
 const has=saved.some(x=>x.slug===guide.slug)
 const next=has?saved.filter(x=>x.slug!==guide.slug):[guide,...saved]
 if(store(savedKey,next)){saved=next;chapter();toast(has?'Removed from saved guides':'Guide saved on this device')}break}
 case 'next':{
 const key=today(),next={...days,[key]:[...new Set([...(days[key]||[]),guide.slug+'/'+index])]}
 if(store(progressKey,next))days=next
 if(index+1<guide.sections.length){index++;chapter();scrollTo(0,0)}else{localStorage.removeItem('uni.last');location.hash='home';toast('Guide complete!')}break}
 case 'prev':index--;chapter();scrollTo(0,0);break
 }
})
$('#avatar').textContent=name?name.slice(0,2).toUpperCase():'Me'
$('#install').hidden=standalone();$('#install').onclick=install
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pendingInstall=e})
window.addEventListener('appinstalled',()=>{$('#install').hidden=true})
window.addEventListener('hashchange',render)
window.addEventListener('offline',network);window.addEventListener('online',()=>{network();render()})
if('serviceWorker'in navigator)navigator.serviceWorker.register('/uni-sw.js',{scope:'/uni'}).catch(()=>toast('Offline launch unavailable in this browser.'))
network();render()
if(location.hash==='#install'&&!standalone())install()
fetch('/api/unibix/features').then(r=>r.json()).then(d=>{partners=d.features?.studyPartners===true;if(partners&&$('#papers'))home()}).catch(()=>{})
