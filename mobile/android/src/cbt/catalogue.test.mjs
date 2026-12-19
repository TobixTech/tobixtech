import {test} from 'node:test'
import assert from 'node:assert/strict'
import {appendCatalogue,parseExamCataloguePage} from './catalogue.ts'
import {parseActiveAttempt,questionPositions,sameQuestionSet} from './contract.ts'

const item=id=>({id,title:'Physics',code:'PHY 102',frozen:false,visual:false,level:'100',semester:'second',department:'Physics',questions:150,minutes:60})
test('accepts a full catalogue page with stable offsets and deduplicates overlaps',()=>{
  const rows=Array.from({length:30},(_,i)=>item('id-'+i))
  const parsed=parseExamCataloguePage({rows,nextOffset:30})
  assert.deepEqual(parsed,{rows,nextOffset:30})
  assert.deepEqual(appendCatalogue(parsed.rows,[{...item('id-29'),frozen:true},item('id-30')]).slice(-2),[{...item('id-29'),frozen:true},item('id-30')])
  assert.equal(parseExamCataloguePage({rows:[item('bad'),{...item('invalid'),questions:0}],nextOffset:null}),null)
  assert.equal(parseExamCataloguePage({rows,nextOffset:'30'}),null)
})
test('maps all 150 real-sized questions, including the last and flagged ones',()=>{
  const questions=Array.from({length:150},(_,i)=>({id:'q'+(i+1),text:'Prompt '+(i+1),options:[{id:'a',text:'Option A'},{id:'b',text:'Option B'}]}))
  const raw={id:'attempt',examId:'set',deadlineMs:500000,serverNowMs:10000,questions,answers:{q1:'b',q150:'a'}}
  const attempt=parseActiveAttempt(raw)
  assert.ok(attempt)
  const flags=new Set(['q1','q150','q50'])
  assert.equal(questionPositions(attempt,flags,'all').length,150)
  assert.deepEqual(questionPositions(attempt,flags,'flagged'),[0,49,149])
  const unanswered=questionPositions(attempt,flags,'unanswered')
  assert.equal(unanswered.length,148)
  assert.equal(unanswered[0],1)
  assert.equal(unanswered.at(-1),148)
  assert.ok(sameQuestionSet(attempt,parseActiveAttempt({...raw,answers:{q1:'a'}})))
  assert.equal(sameQuestionSet(attempt,parseActiveAttempt({...raw,questions:questions.slice(0,149),answers:{q1:'a'}})),false)
  assert.equal(parseActiveAttempt({...raw,questions:[{...questions[0],correct:'a'},...questions.slice(1)]}),null)
})

test('server scoping and ordering prevent filtered pages from truncating the whole school',async()=>{
  const {readFile}=await import('node:fs/promises')
  const {default:ts}=await import('typescript')
  const raw=await readFile(new URL('../../website/lib/unibix/exam-list-v11.ts',import.meta.url),'utf8')
  const js=ts.transpileModule(raw,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
  const searchModule={}
  const search=await readFile(new URL('../../website/lib/unibix/catalogue-search.ts',import.meta.url),'utf8')
  Function('exports',ts.transpileModule(search,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(searchModule)
  const compiled={}
  Function('exports','require',js)(compiled,specifier=>{
    if(specifier==='@/lib/cbt/companion-guide-links')return {publishedExamGuideLinks:async()=>new Map()}
    if(specifier==='./catalogue-search')return searchModule
    assert.equal(specifier,'./identity')
    return {officialSchool:'test-school'}
  })
  const calls=[]
  const rows=Array.from({length:31},(_,i)=>({id:String(i),title:'Physics',course_code:'PHY 102',is_frozen:true,department:'Physics',level:'100 Level',semester:'second',total_questions:100,duration_minutes:60}))
  const builder=new Proxy({},{
    get(_target,name){
      return (...args)=>{
        calls.push([name,...args])
        if(name==='range')return Promise.resolve({data:rows,error:null})
        return builder
      }
    }
  })
  const data=await compiled.examCataloguePage(builder,{search:'PHY102',level:'100',semester:'second',department:'Physics',sort:'questions',offset:60})
  assert.equal(data.nextOffset,90)
  assert.equal(data.rows.length,30)
  assert.equal(data.rows[0].level,'100')
  assert.equal(data.rows[0].frozen,true)
  assert.deepEqual(calls.filter(([method])=>method==='eq'),[['eq','school','test-school'],['eq','published',true],['eq','semester','second']])
  assert.deepEqual(calls.find(([method])=>method==='in'),['in','level',['100','100 Level']])
  assert.ok(calls.find(([method])=>method==='or')[1].includes('course_code.ilike.%PHY%102%'))
  assert.ok(calls.some(([fn,key,n])=>fn==='gte'&&key==='total_questions'&&n===1))
  assert.deepEqual(calls.slice(-3),[['order','total_questions',{ascending:false}],['order','id'],['range',60,90]])
  assert.equal(await compiled.examCataloguePage(builder,{offset:1}),null)
  assert.equal(await compiled.examCataloguePage(builder,{search:'A,B%'}),null)
})
