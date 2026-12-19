const test=require('node:test')
const assert=require('node:assert/strict')
const {mkdtempSync,rmSync}=require('node:fs')
const {tmpdir}=require('node:os')
const {join}=require('node:path')
const {DatabaseSync}=require('node:sqlite')
const model=require('./model.ts')
const {initDatabase,readValue,writeValue}=require('../local.ts')

const slug='introductory-physics-ii-phy-102'
const uuid='0c1899aa-02a0-4594-90f5-70e50ea86f6d'
const guide={id:slug,title:'Introductory Physics II',code:'PHY 102',summary:'Magnetism',chapters:[
 {title:'Electric fields',body:'An electric field describes force per unit charge.'},
 {title:'Magnetic fields',body:'A moving charge can feel a magnetic force.'},
]}
test('handles legacy slug and compatible UUID, ignoring one bad row',()=>{
 const rows=model.parseGuideCards([guide,{...guide,id:'../other'}, {...guide,id:uuid},guide])
 assert.deepEqual(rows.map(i=>i.id),[slug,uuid])
 assert.ok(model.studyMatches(guide,'phy102'))
 assert.equal(model.parseStudyPage({items:rows,nextOffset:25},0).nextOffset,25)
 assert.throws(()=>model.parseStudyPage({items:rows,nextOffset:25},25))
})
test('download and progress survive a cold reopening with real SQLite and no network',async()=>{
 const folder=mkdtempSync(join(tmpdir(),'study-v11-'));const path=join(folder,'offline.sqlite')
 function open(){
  const d=new DatabaseSync(path)
  return {close:()=>d.close(),execAsync:async sql=>d.exec(sql),getFirstAsync:async(sql,...args)=>d.prepare(sql).get(...args),runAsync:async(sql,...args)=>d.prepare(sql).run(...args)}
 }
 try{
  let db=open()
  await initDatabase(db)
  await writeValue(db,model.savedGuideKey,JSON.stringify([guide,{bad:true}]))
  const downloads=model.addSavedGuide(model.decodeSavedGuides(await readValue(db,model.savedGuideKey)),{...guide,id:uuid})
  await writeValue(db,model.savedGuideKey,JSON.stringify(downloads))
  await writeValue(db,model.studyProgressKey,JSON.stringify(model.rememberChapter([],guide,1)))
  db.close()
  db=open()
  const offline=model.decodeSavedGuides(await readValue(db,model.savedGuideKey))
  assert.equal(offline.length,2)
  assert.deepEqual(offline[1],guide)
  const progress=model.decodeStudyProgress(await readValue(db,model.studyProgressKey))
  assert.equal(model.resumeChapter(offline[1],progress),1)
  assert.equal(offline[1].chapters[1].body,'A moving charge can feel a magnetic force.')
  db.close()
 }finally{rmSync(folder,{recursive:true,force:true})}
})
test('website study handler emits old-client UUIDs and validates exact published guide on read',async()=>{
 const ts=require('typescript'),Module=require('node:module'),fs=require('node:fs')
 const target=join(__dirname,'../../website/lib/unibix/study-v11.ts')
 const sandbox=new Module(target,module)
 let content={registered:true,guide:{sections:[
  {topic:'Electric fields',lesson:'Lesson',detail:['Supporting paragraph'],example:'Example',check:{prompt:'Prompt',answer:'Answer'}},
  {topic:'Magnetic fields',lesson:'Lesson 2',example:'Example 2'},
 ]}}
 sandbox.require=id=>{
  if(id==='server-only')return {}
  if(id==='@/lib/cbt/bundled-study-guides')return {findBundledStudyGuide(){throw Error('Managed guide cannot fall through')}}
  if(id==='./catalogue-search')return require('../../website/lib/unibix/catalogue-search.ts')
  if(id==='./identity')return {officialSchool:'fuoye',uidPattern:/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i}
  if(id==='@/lib/cbt/published-study-pairs')return {loadManagedStudyGuide:async requested=>{assert.equal(requested,slug);return content}}
  throw new Error('Unexpected import '+id)
 }
 sandbox._compile(ts.transpileModule(fs.readFileSync(target,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,target)
 const {guideApi}=sandbox.exports
 const row={id:uuid,title:guide.title,course_code:guide.code,description:guide.summary,resource_url:'/study-resources/guides/'+slug}
 const trace=[]
 function db(rows){
  return {from(table){
   trace.push(['from',table])
   assert.equal(table,'student_resources')
   const builder={}
   let found=rows[0]
   builder.in=(key,values)=>{trace.push(['in',key,values]);found=rows.find(r=>values.includes(r[key]));return builder}
   for(const name of ['select','eq','or','order','limit'])builder[name]=(...args)=>{trace.push([name,...args]);return builder}
   builder.range=(...args)=>{trace.push(['range',...args]);return Promise.resolve({data:rows})}
   builder.maybeSingle=()=>Promise.resolve({data:found})
   return builder
  }}
 }
 const rows=Array.from({length:60},(_,i)=>({...row,id:'0c1899aa-02a0-4594-90f5-'+(i+'').padStart(12,'0')}))
 rows[2]={...rows[2],resource_url:'https://invalid.test/guide'}
 const legacy=await (await guideApi(db(rows),'guide-list',{})).json()
 assert.equal(legacy.length,49)
 assert.ok(legacy.every(r=>r.id.length===36))
 const page=await (await guideApi(db(rows),'guide-page',{p_search:'PHY 102',p_offset:25})).json()
 assert.deepEqual(model.parseStudyPage(page,25),{items:page.items,nextOffset:50})
 assert.ok(trace.some(i=>i[0]==='range'&&i[1]===25&&i[2]===50))
 assert.ok(trace.some(i=>i[0]==='or'&&i[1].includes('PHY%102')))
 const first=await guideApi(db([row]),'guide',{p_id:uuid})
 const fromUuid=model.parseStudyGuide(await first.json())
 assert.equal(fromUuid.id,uuid)
 assert.equal(fromUuid.chapters.length,2)
 assert.ok(fromUuid.chapters[0].body.includes('Answer: Answer'))
 const fromSlug=model.parseStudyGuide(await (await guideApi(db([row]),'guide',{p_id:slug})).json())
 assert.equal(fromSlug.id,slug)
 assert.ok(trace.some(i=>i[0]==='eq'&&i[1]==='is_published'&&i[2]===true))
 assert.ok(trace.some(i=>i[0]==='eq'&&i[1]==='school'&&i[2]==='fuoye'))
 assert.ok(trace.some(i=>i[0]==='eq'&&i[1]==='file_type'&&i[2]==='study_guide'))
 assert.equal((await guideApi(db([{...row,resource_url:'/study-resources/guides/different'}]),'guide',{p_id:slug})).status,404)
 content={registered:true,guide:{sections:[]}}
 assert.equal((await guideApi(db([row]),'guide',{p_id:uuid})).status,422)
})
