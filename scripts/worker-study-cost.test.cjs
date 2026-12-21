const test = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const vm = require("node:vm")
const ts = require(process.env.WORKER_STUDY_TEST_TYPESCRIPT || "typescript")

function compiled(path, imports) {
  const output = ts.transpileModule(fs.readFileSync(path, "utf8"), {
    fileName: path,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    reportDiagnostics: true,
  })
  assert.deepEqual(output.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error), [])
  const module = { exports: {} }
  vm.runInNewContext(output.outputText, {
    module, exports: module.exports, require: (name) => {
      assert.ok(Object.hasOwn(imports, name), `Unexpected import ${name}`)
      const value = imports[name]
      return typeof value === "function" ? value() : value
    },
  }, { filename: path, timeout: 5000 })
  return module.exports
}

const school = "Federal University Oye-Ekiti (FUOYE)"
const base = { school, department:"Physics", level:"100", subject:"Physics I", course_code:" PHY 101 ", duration_minutes:60, total_questions:100, semester:"first", is_frozen:false }
const exams = [
  { ...base, id:"exam1", title:"First", description:"One" },
  { ...base, id:"exam2", title:"Second", description:null, is_frozen:true, semester:"second" },
  { ...base, id:"exam3", title:"Same code, other placement", description:null, department:"Chemistry" },
  { ...base, id:"exam4", title:"Subject fallback", subject:"MTH 101", course_code:null, description:null },
]
function mockCatalog(responses) {
  const calls = []
  const filters = []
  let legacyCalls = 0
  const api = compiled("lib/cbt/catalog.ts", {
    "server-only": {},
    "@/lib/exam-practice": { listPublishedExams: async () => { legacyCalls++; return exams } },
    "@/lib/supabase/service": {createServiceClient:() => ({ from(name) {
      calls.push(name)
      assert.ok(Object.hasOwn(responses,name),`Unexpected table ${name}`)
      const chain = {
        select() {return chain},
        eq(key,value) {filters.push([name,key,value]);return chain},
        in() {return chain},
        order() {return chain},
        then(ok,no) {return Promise.resolve(responses[name]).then(ok,no)},
      }
      return chain
    }})},
  })
  return { api, calls, filters, legacyCalls:() => legacyCalls }
}
const readable = value => JSON.parse(JSON.stringify(value))
test("missing normalized schema needs one probe; legacy groups preserve ordering and locks", async () => {
  const {api,calls,legacyCalls} = mockCatalog({ cbt_schools:{error:{code:"PGRST205"}} })
  const result = readable(await api.loadCbtCatalog())
  assert.deepEqual(calls,["cbt_schools"])
  assert.equal(legacyCalls(),1)
  assert.equal(result.mode,"legacy")
  assert.deepEqual(result.courses.map(x=>[x.id,x.department,x.code,x.sets.map(s=>[s.id,s.semester,s.is_frozen,s.question_count])]),[
    ["exam1","Physics","PHY 101",[["exam1","first",false,100],["exam2","second",true,100]]],
    ["exam3","Chemistry","PHY 101",[["exam3","first",false,100]]],
    ["exam4","Physics","MTH 101",[["exam4","first",false,100]]],
  ])
})
test("normalized publication checks still use only published sets and preserve counts", async()=>{
  const {api,filters,legacyCalls}=mockCatalog({
    cbt_schools:{data:[{id:"s",name:school}]}, cbt_departments:{data:[{id:"d",school_id:"s",name:"Physics"}]},
    cbt_courses:{data:[{id:"c",department_id:"d",level:"100",code:"PHY101",title:"Physics"}]},
    cbt_exam_sets:{data:[{id:"x",course_id:"c",title:"Practice",description:null,duration_minutes:30,exam_type:"practice",semester:"second",is_frozen:true}]},
    cbt_questions:{data:[{exam_set_id:"x"},{exam_set_id:"x"}]},
  })
  const result=readable(await api.loadCbtCatalog())
  assert.deepEqual(filters,[["cbt_exam_sets","publish_status","published"]])
  assert.equal(legacyCalls(),0)
  assert.equal(result.mode,"cbt")
  assert.equal(result.courses[0].sets[0].question_count,2)
  assert.equal(result.courses[0].sets[0].is_frozen,true)
})
test("an incomplete normalized schema retains legacy coverage", async()=>{
  const {api}=mockCatalog({
    cbt_schools:{data:[{id:"s",name:school}]},cbt_departments:{error:{code:"PGRST205"}},
    cbt_courses:{data:[]},cbt_exam_sets:{data:[]},
  })
  assert.equal((await api.loadCbtCatalog()).mode,"legacy")
})

function guideMock(data,limit=null) {
  let managedLoads=0, bundleLoads=0
  const managed = {code:"GST 101",title:"Study guide",sections:[{topic:"Topic",lesson:"Lesson",example:"Example"}]}
  const p=compiled("app/study-resources/guides/[slug]/page.tsx", {
    "react":{cache:(fn)=>{const seen=new Map();return (key)=>{if(!seen.has(key)) seen.set(key,fn(key));return seen.get(key)}}},
    "react/jsx-runtime":{jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props}),Fragment:"fragment"},
    "@/components/unibix-study-recommendation":{UniBixStudyRecommendation:"recommendation"},
    "@/lib/cbt/published-study-pairs":{loadManagedStudyGuide:async()=>{managedLoads++;return data(managed)}},
    "@/lib/cbt/bundled-study-guides":()=>{bundleLoads++;return {findBundledStudyGuide:slug=>slug==="legacy"?{guide:managed,additional:managed}:null}},
    "next/navigation":{notFound:()=>{throw new Error("404")}},
    "@/lib/revenue/core":{ready:()=>limit!==null,chapters:async()=>limit,student:async()=>null},
    "./case-guides.json":{default:[]},
    "./reader":{default:"reader"},
  })
  return {p,counts:()=>[managedLoads,bundleLoads]}
}
const props=slug=>({params:Promise.resolve({slug}),searchParams:Promise.resolve({exam:"untrusted-query-parameter"})})
test("managed metadata and reader share one lookup and skip legacy bundle import", async()=>{
  const {p,counts}=guideMock(guide=>({registered:true,guide,examId:"public-cbt"}))
  const [meta,page]=await Promise.all([p.generateMetadata(props("managed")),p.default(props("managed"))])
  assert.equal(meta.alternates.canonical,"https://tobixfuoye.com.ng/study-resources/guides/managed")
  assert.equal(page.props.children.find(c=>c?.type==="reader").props.managedExamId,"public-cbt")
  assert.deepEqual(counts(),[1,0])
})
test("a registered private guide still returns 404 and cannot fall through to a legacy slug",async()=>{
  const {p,counts}=guideMock(()=>({registered:true,guide:null,examId:null}))
  await assert.rejects(p.default(props("legacy")),/404/)
  assert.deepEqual(counts(),[1,0])
})
test("legacy guide fallback and missing-guide 404 are preserved",async()=>{
  const a=guideMock(()=>({registered:false}))
  assert.match((await a.p.generateMetadata(props("legacy"))).title.absolute,/GST 101/)
  assert.deepEqual(a.counts(),[1,1])
  const b=guideMock(()=>({registered:false}))
  await assert.rejects(b.p.default(props("not-found")),/404/)
})

test("the Basic reader never receives the third chapter",async()=>{
  const {p}=guideMock(guide=>({registered:true,guide:{...guide,sections:[...guide.sections,...guide.sections,{lesson:"unreleased chapter"}]},examId:"cbt"}),2)
  const page=await p.default(props("managed"))
  assert.equal(page.props.children.find(c=>c?.type==="reader").props.additional.sections.length,2)
  assert.doesNotMatch(JSON.stringify(page),/unreleased chapter/)
})
