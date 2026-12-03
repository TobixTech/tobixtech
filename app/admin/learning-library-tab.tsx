"use client"

import {uploadToMediaStorage} from "@/lib/media/client"
import { namedStudyUpload } from "@/lib/media/study-filename"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  ArrowLeft,
  BookOpen,
  Check,
  Download,
  Eye,
  EyeOff,
  FileQuestion,
  FileSpreadsheet,
  FileText,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  Snowflake,
  Sun,
  X,
} from "lucide-react"

type Exam = {
  id: string
  title: string
  description: string | null
  school: string
  department: string
  level: string
  subject: string
  course_code: string | null
  duration_minutes: number
  total_questions: number
  published: boolean
  semester: "first" | "second"
  is_frozen: boolean
}

type Question = {
  id: string
  exam_id: string
  question_text: string
  option_a: string
  option_b: string
  option_c: string
  option_d: string
  correct_option: "a" | "b" | "c" | "d"
  explanation: string | null
  topic: string | null
  difficulty: "easy" | "medium" | "hard"
}

type Resource = {
  id: string
  title: string
  description: string | null
  school: string
  category: string
  department: string
  level: string
  course_code: string | null
  file_type: string
  resource_url: string
  is_published: boolean
}

type CourseItem={id:string;school:string;department:string;course_code:string;course_title:string;level:number;semester:"first"|"second";credit_units:number;is_general:boolean;source_url:string|null}
type LibraryData = { exams: Exam[]; questions: Question[]; resources: Resource[]; course_catalog:CourseItem[] }
type ExamForm = Omit<Exam, "id" | "total_questions"> & { id?: string }
type QuestionForm = Omit<Question, "id"> & { id?: string }
type ResourceForm = Omit<Resource, "id"> & { id?: string }

const blankExam: ExamForm = {
  title: "",
  description: "",
  school: "Federal University Oye-Ekiti (FUOYE)",
  department: "",
  level: "",
  subject: "",
  course_code: "",
  duration_minutes: 30,
  published: false,
  semester: "first",
  is_frozen: false,
}
const blankQuestion = (examId = ""): QuestionForm => ({
  exam_id: examId,
  question_text: "",
  option_a: "",
  option_b: "",
  option_c: "",
  option_d: "",
  correct_option: "a",
  explanation: "",
  topic: "",
  difficulty: "medium",
})
const blankResource: ResourceForm = {
  title: "",
  description: "",
  school: "Federal University Oye-Ekiti (FUOYE)",
  category: "Lecture notes",
  department: "General",
  level: "All levels",
  course_code: "",
  file_type: "pdf",
  resource_url: "",
  is_published: false,
}

const inputClass = "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/15"
const selectClass = `${inputClass} appearance-none`
const labelClass = "mb-1.5 block text-xs font-medium text-slate-400"

async function requestLibrary(url: string, init?: RequestInit) {
  const response = await fetch(url, init)
  const contentType = response.headers.get("content-type") ?? ""
  const body = contentType.includes("application/json") ? await response.json() : null
  if (!response.ok) throw new Error(body?.error || `Request failed (${response.status})`)
  if (!body) throw new Error("The server returned an unexpected response")
  return body
}

type ImportQuestion = {
  subject: string
  course_code: string
  question_text: string
  option_a: string
  option_b: string
  option_c: string
  option_d: string
  correct_option: string
  explanation: string
  topic: string
  difficulty: string
}

function parseCsv(text: string) {
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let quoted = false
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"'
        index += 1
      } else if (character === '"') {
        quoted = false
      } else {
        field += character
      }
    } else if (character === '"' && field.length === 0) {
      quoted = true
    } else if (character === ",") {
      row.push(field)
      field = ""
    } else if (character === "\n" || character === "\r") {
      row.push(field)
      if (row.some(cell => cell.trim())) rows.push(row)
      row = []
      field = ""
      if (character === "\r" && text[index + 1] === "\n") index += 1
    } else {
      field += character
    }
  }
  if (quoted) throw new Error("The CSV has an unclosed quoted cell.")
  row.push(field)
  if (row.some(cell => cell.trim())) rows.push(row)
  return rows
}

const csvHeaders = ["subject", "course_code", "question_text", "option_a", "option_b", "option_c", "option_d", "correct_option", "explanation", "topic", "difficulty"]

function downloadQuestionTemplate(exam: Exam) {
  const starterRow = [exam.subject, exam.course_code ?? "", ...Array(csvHeaders.length - 2).fill("")]
    .map(value => `"${String(value).replace(/"/g, '""')}"`)
    .join(",")
  const blob = new Blob(["\uFEFF", csvHeaders.join(","), "\r\n", starterRow, "\r\n"], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = "exam-questions-template.csv"
  link.click()
  URL.revokeObjectURL(url)
}

function QuestionFileImporter({ exam, onImported }: { exam: Exam; onImported: () => void }) {
  const [questions, setQuestions] = useState<ImportQuestion[]>([])
  const [fileName, setFileName] = useState("")
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [importing, setImporting] = useState(false)

  async function readFile(file?: File) {
    setError("")
    setMessage("")
    setQuestions([])
    setFileName("")
    if (!file) return
    if (exam.published) {
      setError("Unpublish this exam before importing. Review the questions, then publish the exam again.")
      return
    }
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("For this importer, upload a CSV file. Download the template to use the required format.")
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("CSV files must be 2 MB or smaller.")
      return
    }
    try {
      const rows = parseCsv(await file.text())
      const headers = rows.shift()?.map(header => header.replace(/^\uFEFF/, "").trim().toLowerCase()) ?? []
      const indexes = new Map(headers.map((header, index) => [header, index]))
      const missingHeaders = csvHeaders.slice(0, 8).filter(header => !indexes.has(header))
      if (missingHeaders.length) throw new Error(`Missing required columns: ${missingHeaders.join(", ")}.`)
      const parsed = rows.map((row, index) => {
        const cell = (header: string) => row[indexes.get(header) ?? -1]?.trim() ?? ""
        if (csvHeaders.slice(2).every(header => !cell(header))) return null
        const correctOption = cell("correct_option").toLowerCase()
        if (!cell("subject") || !cell("course_code")) throw new Error(`Row ${index + 2} needs a subject and course_code.`)
        if (!cell("question_text") || ["option_a", "option_b", "option_c", "option_d"].some(key => !cell(key))) {
          throw new Error(`Row ${index + 2} needs a question and all four options.`)
        }
        if (!["a", "b", "c", "d"].includes(correctOption)) throw new Error(`Row ${index + 2} correct_option must be a, b, c, or d.`)
        const difficulty = cell("difficulty").toLowerCase() || "medium"
        if (!["easy", "medium", "hard"].includes(difficulty)) throw new Error(`Row ${index + 2} difficulty must be easy, medium, or hard.`)
        return {
          subject: cell("subject"),
          course_code: cell("course_code").replace(/\s+/g, "").toUpperCase(),
          question_text: cell("question_text"),
          option_a: cell("option_a"),
          option_b: cell("option_b"),
          option_c: cell("option_c"),
          option_d: cell("option_d"),
          correct_option: correctOption,
          explanation: cell("explanation"),
          topic: cell("topic"),
          difficulty,
        }
      }).filter((row): row is ImportQuestion => row !== null)
      if (!parsed.length) {
        throw new Error("This template has no question data yet. Fill in row 2 (the first row below the headers) with a question, options A–D, and the correct option (a, b, c, or d), then upload it again.")
      }
      if (parsed.length > 500) throw new Error("Import up to 500 questions at a time.")
      const courseCode = (exam.course_code ?? "").replace(/\s+/g, "").toUpperCase()
      const fileCourseCode = parsed[0].course_code
      const inconsistentCode = parsed.some(row => row.course_code !== fileCourseCode)
      if (inconsistentCode) throw new Error("Every question row in one import must use the same course_code.")
      const mismatch = parsed.find(row =>
        row.subject.toLocaleLowerCase() !== exam.subject.trim().toLocaleLowerCase()
        || (courseCode && row.course_code !== courseCode)
      )
      if (mismatch) {
        throw new Error(courseCode
          ? `File subject/course_code must match this exam: ${exam.subject} / ${exam.course_code}.`
          : `The file subject must match this exam (${exam.subject}). Its course code ${fileCourseCode} will be saved to the exam when imported.`)
      }
      setQuestions(parsed)
      setFileName(file.name)
    } catch (parseError) {
      setError(parseError instanceof Error ? parseError.message : "Unable to read this CSV file.")
    }
  }

  async function importQuestions() {
    if (!questions.length) return
    setImporting(true)
    setError("")
    setMessage("")
    try {
      const result = await requestLibrary("/api/admin/learning-library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "import_questions", exam_id: exam.id, questions }),
      })
      setMessage(`${result.imported} questions imported into ${result.course_code || exam.course_code || "the selected exam"}.`)
      setQuestions([])
      setFileName("")
      onImported()
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : "Unable to import questions.")
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-cyan-900/60 bg-cyan-950/10 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="flex items-center gap-2 text-sm font-semibold text-white"><FileSpreadsheet size={16} className="text-cyan-300" /> Import question CSV</h4>
          <p className="mt-1 text-xs leading-5 text-slate-400">Download the blank template, then fill row 2 beneath the headers with your first question. Add one question per row. Keep the subject unchanged{exam.course_code ? " and use the exam’s course code" : "; the first import will set the exam’s course code"}; use a, b, c, or d for the correct option. Explanation, topic, and difficulty are optional.</p>
        </div>
        <button type="button" onClick={() => downloadQuestionTemplate(exam)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200"><Download size={14} /> Download template</button>
      </div>
      {exam.published && <p className="rounded-lg border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-200">Unpublish this exam before importing so students do not see unreviewed questions.</p>}
      <label className={`flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-700 bg-slate-950/50 px-4 py-4 text-sm text-slate-300 transition ${exam.published ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:border-cyan-500"}`}>
        <Upload size={16} className="text-cyan-300" />
        {fileName || (exam.published ? "Unpublish exam to import" : "Choose a .csv question file")}
        <input type="file" accept=".csv,text/csv" disabled={exam.published} className="sr-only" onChange={event => { void readFile(event.target.files?.[0]); event.currentTarget.value = "" }} />
      </label>
      {questions.length > 0 && (
        <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <p className="text-xs font-semibold text-emerald-300">{questions.length} questions ready for {exam.course_code} · {exam.subject}</p>
          <ul className="mt-2 space-y-1.5 text-xs text-slate-400">
            {questions.slice(0, 3).map((question, index) => <li key={`${index}-${question.question_text}`} className="truncate">{index + 1}. {question.question_text}</li>)}
            {questions.length > 3 && <li>…and {questions.length - 3} more</li>}
          </ul>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
      {message && <p role="status" className="text-xs text-emerald-300">{message}</p>}
      {questions.length > 0 && <button type="button" onClick={() => void importQuestions()} disabled={importing || exam.published} className="inline-flex h-9 items-center gap-2 rounded-lg bg-cyan-400 px-3 text-xs font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"><Check size={14} />{importing ? "Importing…" : `Import ${questions.length} questions`}</button>}
    </div>
  )
}

export function LearningLibraryTab() {
  const [section, setSection] = useState<"exams" | "resources" | "courses">("courses")
  const [data, setData] = useState<LibraryData>({ exams: [], questions: [], resources: [],course_catalog:[] })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingResource, setUploadingResource] = useState(false)
  const [freezing, setFreezing] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [examForm, setExamForm] = useState<ExamForm | null>(null)
  const [selectedExam, setSelectedExam] = useState("")
  const [questionForm, setQuestionForm] = useState<QuestionForm | null>(null)
  const [resourceForm, setResourceForm] = useState<ResourceForm | null>(null)
  const [courseSearch,setCourseSearch]=useState("")
  const [examSearch, setExamSearch] = useState("")
  const [examSort, setExamSort] = useState<"recent" | "course" | "questions">("recent")
  const [mobileQuestions, setMobileQuestions] = useState(false)
  const [focusTarget, setFocusTarget] = useState<"exams" | "questions" | "form" | null>(null)
  const examsHeading = useRef<HTMLHeadingElement>(null)
  const questionsHeading = useRef<HTMLHeadingElement>(null)
  const questionFormRef = useRef<HTMLFormElement>(null)
  const lastExamButton = useRef<HTMLButtonElement | null>(null)
  const handledExamLink = useRef(false)

  useEffect(() => {
    if (loading || section !== "exams" || !focusTarget) return
    const target = focusTarget === "form" ? questionFormRef.current
      : focusTarget === "questions" ? questionsHeading.current
      : lastExamButton.current?.isConnected ? lastExamButton.current : examsHeading.current
    if (!target) return
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: "start", inline: "nearest" })
    setFocusTarget(null)
  }, [loading, section, focusTarget])

  function openQuestions(examId: string, trigger?: HTMLButtonElement) {
    if (saving || (questionForm && questionForm.exam_id !== examId && !window.confirm("Discard this question edit?"))) return
    if (questionForm?.exam_id !== examId) setQuestionForm(null)
    if (trigger) lastExamButton.current = trigger
    setSelectedExam(examId)
    setMobileQuestions(true)
    setFocusTarget("questions")
  }

  function backToExams() {
    if (saving || (questionForm && !window.confirm("Discard this question edit?"))) return
    setQuestionForm(null)
    setMobileQuestions(false)
    setFocusTarget("exams")
  }

  function openQuestionForm(question: QuestionForm) {
    if (saving || (questionForm && !window.confirm("Discard this question edit?"))) return
    setQuestionForm(question)
    setMobileQuestions(true)
    setFocusTarget("form")
  }

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const result = await requestLibrary("/api/admin/learning-library") as LibraryData
      setData({...result,course_catalog:result.course_catalog??[]})
      const requested = !handledExamLink.current ? new URLSearchParams(window.location.search).get("exam_id") : null
      handledExamLink.current = true
      if (requested && result.exams.some(exam => exam.id === requested)) {
        setSelectedExam(requested)
        setSection("exams")
        setMobileQuestions(true)
        setFocusTarget("questions")
      } else {
        setSelectedExam(current => result.exams.some(exam => exam.id === current) ? current : result.exams[0]?.id ?? "")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load the learning library")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  async function save(action: "exam" | "question" | "resource", payload: Record<string, unknown>) {
    setSaving(true)
    setError("")
    setMessage("")
    try {
      await requestLibrary("/api/admin/learning-library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      })
      setMessage(action === "exam" ? "Exam saved." : action === "question" ? "Question saved." : "Resource saved.")
      setExamForm(null)
      setQuestionForm(null)
      setResourceForm(null)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save this record")
    } finally {
      setSaving(false)
    }
  }

  async function remove(entity: "exam" | "question" | "resource", id: string, title: string) {
    if (!window.confirm(`Delete "${title}"? This action cannot be undone.`)) return
    setError("")
    setMessage("")
    try {
      await requestLibrary(`/api/admin/learning-library?entity=${entity}&id=${encodeURIComponent(id)}`, { method: "DELETE" })
      setMessage("Record deleted.")
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete this record")
    }
  }

  async function setFreeze(payload: { semester?: "first" | "second"; examId?: string }, frozen: boolean) {
    setFreezing(true); setError(""); setMessage("")
    try {
      await requestLibrary("/api/admin/learning-library/freeze", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, frozen }),
      })
      setMessage(frozen ? "Exams frozen successfully." : "Exams unfrozen successfully.")
      await load()
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to update freeze status") }
    finally { setFreezing(false) }
  }
  const visibleCourses=data.course_catalog.filter(course=>course.level===100&&course.semester==="first"&&[course.course_code,course.course_title].join(" ").toLowerCase().includes(courseSearch.toLowerCase()))
  function prepareCourse(course:CourseItem){
    setExamForm({...blankExam, title:`${course.course_code} | ${course.course_title} | Practice Set 1`,
      course_code:course.course_code,subject:course.course_title,school:course.school,
      department:course.is_general?"General Studies (All Departments)":course.department,
      level:`${course.level} Level`,semester:course.semester,published:false,
      description:`Unpublished question bank for ${course.course_code}. Review source material and answers before publishing.`})
    setMobileQuestions(false)
    setSection("exams")
    setMessage(`Prepared an unpublished ${course.course_code} exam. Verify the source and answers before publishing.`)
  }
  useEffect(()=>{
    const params=new URLSearchParams(window.location.search)
    const questionId=params.get("question_id")
    if(!questionId||!data.questions.length)return
    const question=data.questions.find(item=>item.id===questionId)
    if(!question)return
    setSelectedExam(question.exam_id)
    setSection("exams")
    setQuestionForm({...question})
    setMobileQuestions(true)
    setFocusTarget("form")
    params.delete("question_id")
    window.history.replaceState(null,"",window.location.pathname+(params.toString()?"?"+params.toString():""))
  },[data.questions])

  const currentQuestions = data.questions.filter(question => question.exam_id === selectedExam)
  const currentExam = data.exams.find(exam => exam.id === selectedExam)
  const examNeedle = examSearch.trim().toLowerCase()
  const visibleExams = data.exams.filter(exam =>
    [exam.title, exam.course_code, exam.department, exam.level, exam.subject].join(" ").toLowerCase().includes(examNeedle)
  )
  if (examSort === "course") visibleExams.sort((a, b) =>
    (a.course_code || a.title).localeCompare(b.course_code || b.title, undefined, { numeric: true }) || a.title.localeCompare(b.title)
  )
  if (examSort === "questions") visibleExams.sort((a, b) => b.total_questions - a.total_questions || a.title.localeCompare(b.title))

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Learning Library</h2>
          <p className="mt-1 text-xs text-slate-400">Manage exam papers, questions, and published study materials.</p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-700 px-3 text-xs font-semibold text-slate-300 hover:border-cyan-500 hover:text-white disabled:opacity-50">
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      <div className="flex max-w-full gap-2 overflow-x-auto border-b border-slate-800">
        <button type="button" onClick={()=>setSection("courses")} className={`inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium ${section==="courses"?"border-cyan-400 text-cyan-300":"border-transparent text-slate-400"}`}><BookOpen size={16}/> Course bank <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px]">{data.course_catalog.length}</span></button>
        <button type="button" onClick={() => setSection("exams")} className={`inline-flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition ${section === "exams" ? "border-cyan-400 text-cyan-300" : "border-transparent text-slate-400 hover:text-white"}`}>
          <FileQuestion size={16} /> Exam practice <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px]">{data.exams.length}</span>
        </button>
        <button type="button" onClick={() => setSection("resources")} className={`inline-flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition ${section === "resources" ? "border-cyan-400 text-cyan-300" : "border-transparent text-slate-400 hover:text-white"}`}>
          <BookOpen size={16} /> Study resources <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px]">{data.resources.length}</span>
        </button>
      </div>

      {message && <p role="status" className="rounded-lg border border-emerald-900 bg-emerald-950/50 px-4 py-3 text-sm text-emerald-300">{message}</p>}
      {error && <p role="alert" className="rounded-lg border border-rose-900 bg-rose-950/50 px-4 py-3 text-sm text-rose-300">{error}</p>}
      {loading && <div className="flex items-center gap-2 py-5 text-sm text-slate-400"><Loader2 size={16} className="animate-spin" />Loading learning library…</div>}

      {!loading&&section==="courses"&&<section className="min-w-0 space-y-4">
        <div className="rounded-2xl border border-cyan-500/20 bg-slate-900 p-4">
          <h3 className="text-base font-bold text-white">FUOYE verified course bank</h3>
          <p className="mt-2 text-xs leading-6 text-slate-300">100 level · First semester · Software Engineering. Course metadata verified against FUOYE's published departmental programme. Existing exam questions are not automatically moved or regenerated.</p>
          <input className={inputClass+" mt-4"} value={courseSearch} onChange={e=>setCourseSearch(e.target.value)} placeholder="Search GST 101, MTH 101, STA 111..." aria-label="Search verified courses"/>
        </div>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3">{visibleCourses.map(course=>{
          const count=data.exams.filter(e=>(e.course_code||"").replace(/\s/g,"").toUpperCase()===course.course_code.replace(/\s/g,"").toUpperCase()&&e.semester===course.semester).length
          return <article key={course.id} className="flex min-w-0 flex-col rounded-2xl border border-slate-700 bg-slate-900/80 p-4">
            <div className="flex items-center justify-between gap-2"><span className="font-bold text-cyan-300">{course.course_code}</span><span className="text-[10px] text-slate-400">{course.credit_units} units</span></div>
            <h4 className="mt-2 text-sm font-semibold text-white">{course.course_title}</h4>
            <p className="mt-2 text-xs text-slate-400">{count} exam card{count===1?"":"s"} · Goal: 5 reviewed banks</p>
            <div className="mt-auto flex flex-wrap items-center gap-3 pt-4">
              <button type="button" onClick={()=>prepareCourse(course)} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-cyan-300 px-3 text-xs font-bold text-slate-950"><Plus size={15}/> Create draft exam</button>
              {course.source_url&&<a href={course.source_url} target="_blank" rel="noopener noreferrer" className="text-xs text-cyan-200 hover:underline">FUOYE source</a>}
            </div>
          </article>
        })}</div>
        {!visibleCourses.length&&<p className="rounded-xl border border-slate-700 p-4 text-sm text-slate-400">No matching verified course.</p>}
        <p className="text-xs text-slate-400">First-semester course codes are verified. No questions have been invented. Only publish a set after source review, answer-key checking and approval.</p>
      </section>}
      {!loading && section === "exams" && (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <section className={`min-w-0 space-y-3 ${mobileQuestions && currentExam ? "hidden xl:block" : ""}`}>
            <div className="grid gap-3 sm:grid-cols-2">
              {(["first","second"] as const).map(semester => {
                const semesterExams=data.exams.filter(exam=>exam.semester===semester)
                const allFrozen=semesterExams.length>0 && semesterExams.every(exam=>exam.is_frozen)
                return <div key={semester} className="rounded-2xl border border-cyan-600/25 bg-slate-950 p-4"><div className="flex items-center justify-between gap-2"><div><p className="text-sm font-semibold capitalize text-white">{semester} semester</p><p className="mt-1 text-xs text-slate-400">{semesterExams.length} exams · {semesterExams.filter(e=>e.is_frozen).length} frozen</p></div>{allFrozen?<Snowflake size={25} className="animate-pulse text-cyan-300"/>:<Sun size={25} className="text-amber-300"/>}</div><button type="button" disabled={freezing||semesterExams.length===0} onClick={()=>void setFreeze({semester},!allFrozen)} className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 text-xs font-bold text-cyan-200 hover:bg-cyan-400/20 disabled:opacity-40">{allFrozen?<Sun size={15}/>:<Snowflake size={15}/>} {allFrozen?"Unfreeze semester":"Freeze semester"}</button></div>
              })}
            </div>
            <div className="flex items-center justify-between">
              <h3 ref={examsHeading} tabIndex={-1} className="scroll-mt-24 text-sm font-semibold text-white">Exam papers</h3>
              <button type="button" onClick={() => setExamForm({ ...blankExam })} className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-300"><Plus size={14} /> New exam</button>
            </div>
            {examForm && (
              <form onSubmit={event => { event.preventDefault(); void save("exam", examForm) }} className="space-y-3 rounded-xl border border-cyan-900/70 bg-slate-900 p-4">
                <div className="flex items-center justify-between"><h4 className="text-sm font-semibold text-white">{examForm.id ? "Edit exam" : "Create exam"}</h4><button type="button" aria-label="Close exam form" onClick={() => setExamForm(null)} className="text-slate-400 hover:text-white"><X size={17} /></button></div>
                <label className="block"><span className={labelClass}>Title</span><input required maxLength={180} value={examForm.title} onChange={event => setExamForm({ ...examForm, title: event.target.value })} className={inputClass} /></label>
                <label className="block"><span className={labelClass}>School or institution</span><input required maxLength={180} value={examForm.school} onChange={event => setExamForm({ ...examForm, school: event.target.value })} placeholder="e.g. University of Lagos" className={inputClass} /></label>
                <div className="grid grid-cols-2 gap-3">
                  <label><span className={labelClass}>Department</span><input required value={examForm.department} onChange={event => setExamForm({ ...examForm, department: event.target.value })} className={inputClass} /></label>
                  <label><span className={labelClass}>Level</span><input required value={examForm.level} onChange={event => setExamForm({ ...examForm, level: event.target.value })} className={inputClass} /></label>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label><span className={labelClass}>Subject</span><input required value={examForm.subject} onChange={event => setExamForm({ ...examForm, subject: event.target.value })} className={inputClass} /></label>
                  <label><span className={labelClass}>Duration (minutes)</span><input required type="number" min={1} max={1440} value={examForm.duration_minutes} onChange={event => setExamForm({ ...examForm, duration_minutes: Number(event.target.value) })} className={inputClass} /></label>
                </div>
                <label className="block"><span className={labelClass}>Course code (required for file imports)</span><input value={examForm.course_code ?? ""} onChange={event => setExamForm({ ...examForm, course_code: event.target.value.toUpperCase() })} maxLength={40} placeholder="e.g. CSC 101" className={inputClass} /></label>
                <label className="block"><span className={labelClass}>Description</span><textarea rows={2} value={examForm.description ?? ""} onChange={event => setExamForm({ ...examForm, description: event.target.value })} className={inputClass} /></label>
                <label className="block"><span className={labelClass}>Semester</span><select className={selectClass} value={examForm.semester} onChange={event => setExamForm({...examForm,semester:event.target.value as "first"|"second"})}><option value="first">First semester</option><option value="second">Second semester</option></select></label>
                <label className="flex items-center gap-2 text-sm text-slate-300"><input type="checkbox" checked={examForm.published} onChange={event => setExamForm({ ...examForm, published: event.target.checked })} className="accent-cyan-400" />Published on exam practice page</label>
                <button disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-400 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"><Check size={15} />{saving ? "Saving…" : "Save exam"}</button>
              </form>
            )}
            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
              <label className="min-w-0"><span className={labelClass}>Find an exam</span><input type="search" value={examSearch} onChange={event => setExamSearch(event.target.value)} placeholder="Course code, department, or level" className={inputClass} /></label>
              <label><span className={labelClass}>Sort exams</span><select value={examSort} onChange={event => setExamSort(event.target.value as typeof examSort)} className={selectClass}><option value="recent">Newest first</option><option value="course">Course code or title</option><option value="questions">Most questions</option></select></label>
            </div>
            {visibleExams.map(exam => (
              <article key={exam.id} className={`rounded-xl border p-3.5 transition ${selectedExam === exam.id ? "border-cyan-700 bg-cyan-950/20" : "border-slate-800 bg-slate-900/70"}`}>
                <button type="button" onClick={event => openQuestions(exam.id, event.currentTarget)} aria-controls="learning-library-questions" className="min-h-11 w-full scroll-mt-24 text-left">
                  <div className="flex items-start justify-between gap-3"><h4 className="font-medium text-white">{exam.title}</h4><span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${exam.published ? "bg-emerald-950 text-emerald-300" : "bg-slate-800 text-slate-400"}`}>{exam.is_frozen ? "❄ Frozen" : exam.published ? "Published" : "Draft"}</span></div>
                  <p className="mt-1 text-xs text-cyan-200">{exam.school}</p>
                  <p className="mt-1 text-xs text-slate-400">{exam.department} · {exam.level} · {exam.course_code ? `${exam.course_code} · ` : ""}{exam.subject}</p>
                  <p className="mt-2 text-[11px] text-slate-500">{exam.total_questions} questions · {exam.duration_minutes} min</p>
                  <span className="mt-2 inline-block text-xs font-semibold text-cyan-300">Open question editor</span>
                </button>
                <div className="mt-3 flex gap-2 border-t border-slate-800 pt-2.5">
                  <button type="button" onClick={() => { setMobileQuestions(false); setExamForm({ ...exam }) }} className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-300"><Pencil size={13} /> Edit</button>
                  <button type="button" onClick={() => void save("exam", { ...exam, published: !exam.published })} className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-300">{exam.published ? <EyeOff size={13} /> : <Eye size={13} />}{exam.published ? "Unpublish" : "Publish"}</button>
                  <button type="button" disabled={freezing} onClick={() => void setFreeze({examId:exam.id},!exam.is_frozen)} className="inline-flex items-center gap-1.5 text-xs text-cyan-300 hover:text-white disabled:opacity-50">{exam.is_frozen ? <Sun size={13}/> : <Snowflake size={13}/>} {exam.is_frozen ? "Unfreeze" : "Freeze"}</button>
                  <button type="button" onClick={() => void remove("exam", exam.id, exam.title)} className="ml-auto inline-flex items-center gap-1.5 text-xs text-rose-400 hover:text-rose-300"><Trash2 size={13} /> Delete</button>
                </div>
              </article>
            ))}
            {!!data.exams.length && !visibleExams.length && <p className="rounded-xl border border-dashed border-slate-700 p-4 text-sm text-slate-400">No exam papers match your search.</p>}
            {!data.exams.length && <p className="rounded-xl border border-dashed border-slate-700 px-4 py-8 text-center text-sm text-slate-500">No exam papers yet. Create one to start adding questions.</p>}
          </section>

          <section id="learning-library-questions" className={`min-w-0 space-y-3 ${mobileQuestions && currentExam ? "" : "hidden xl:block"}`}>
            <button type="button" onClick={backToExams} disabled={saving} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-700 px-3 text-sm font-medium text-cyan-200 xl:hidden"><ArrowLeft size={16} /> Back to exams</button>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0"><h3 ref={questionsHeading} tabIndex={-1} className="scroll-mt-24 text-sm font-semibold text-white">Questions</h3><p className="mt-1 text-xs text-slate-500">{currentExam ? `For ${currentExam.title} · ${currentQuestions.length} loaded` : "Select an exam paper first"}</p></div>
              <button type="button" disabled={!currentExam || saving} onClick={() => openQuestionForm(blankQuestion(selectedExam))} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-500 disabled:opacity-40"><Plus size={14} /> Add question</button>
            </div>
            {questionForm && (
              <form ref={questionFormRef} tabIndex={-1} aria-label={questionForm.id ? "Edit question" : "Add question"} onSubmit={event => { event.preventDefault(); void save("question", questionForm) }} className="scroll-mt-24 space-y-3 rounded-xl border border-cyan-900/70 bg-slate-900 p-4">
                <div className="flex items-center justify-between"><h4 className="text-sm font-semibold text-white">{questionForm.id ? "Edit question" : "Add question"}</h4><button type="button" aria-label="Close question form" onClick={() => setQuestionForm(null)} className="text-slate-400 hover:text-white"><X size={17} /></button></div>
                <label className="block"><span className={labelClass}>Question</span><textarea required rows={3} value={questionForm.question_text} onChange={event => setQuestionForm({ ...questionForm, question_text: event.target.value })} className={inputClass} /></label>
                <div className="grid gap-3 sm:grid-cols-2">
                  {(["a", "b", "c", "d"] as const).map(option => {
                    const key = `option_${option}` as "option_a" | "option_b" | "option_c" | "option_d"
                    return <label key={option}><span className={labelClass}>Option {option.toUpperCase()}</span><input required value={questionForm[key]} onChange={event => setQuestionForm({ ...questionForm, [key]: event.target.value })} className={inputClass} /></label>
                  })}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label><span className={labelClass}>Correct answer</span><select value={questionForm.correct_option} onChange={event => setQuestionForm({ ...questionForm, correct_option: event.target.value as QuestionForm["correct_option"] })} className={selectClass}>{(["a", "b", "c", "d"] as const).map(option => <option key={option} value={option}>Option {option.toUpperCase()}</option>)}</select></label>
                  <label><span className={labelClass}>Difficulty</span><select value={questionForm.difficulty} onChange={event => setQuestionForm({ ...questionForm, difficulty: event.target.value as QuestionForm["difficulty"] })} className={selectClass}><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label>
                </div>
                <label className="block"><span className={labelClass}>Topic (optional)</span><input value={questionForm.topic ?? ""} onChange={event => setQuestionForm({ ...questionForm, topic: event.target.value })} className={inputClass} /></label>
                <label className="block"><span className={labelClass}>Explanation (optional)</span><textarea rows={2} value={questionForm.explanation ?? ""} onChange={event => setQuestionForm({ ...questionForm, explanation: event.target.value })} className={inputClass} /></label>
                <button disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-400 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"><Check size={15} />{saving ? "Saving…" : "Save question"}</button>
              </form>
            )}
            {currentExam && (
              <QuestionFileImporter
                exam={currentExam}
                onImported={() => {
                  setError("")
                  setMessage("Question file imported and exam question count updated.")
                  void load()
                }}
              />
            )}
            {currentQuestions.map((question, index) => (
              <article key={question.id} className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="flex items-start gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold text-cyan-300">{index + 1}</span><div className="min-w-0 flex-1"><p className="whitespace-pre-wrap text-sm font-medium text-white">{question.question_text}</p><p className="mt-2 text-xs text-slate-400">Correct: <span className="font-semibold uppercase text-emerald-300">{question.correct_option}</span> · {question.difficulty}{question.topic ? ` · ${question.topic}` : ""}</p></div></div>
                <div className="mt-3 flex justify-end gap-4 border-t border-slate-800 pt-2.5">
                  <button type="button" onClick={() => openQuestionForm({ ...question })} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-cyan-200 hover:text-cyan-300"><Pencil size={13} /> Edit question</button>
                  <button type="button" onClick={() => void remove("question", question.id, question.question_text.slice(0, 80))} className="inline-flex items-center gap-1.5 text-xs text-rose-400 hover:text-rose-300"><Trash2 size={13} /> Delete</button>
                </div>
              </article>
            ))}
            {currentExam && !currentQuestions.length && !questionForm && <p className="rounded-xl border border-dashed border-slate-700 px-4 py-8 text-center text-sm text-slate-500">No questions in this paper yet.</p>}
          </section>
        </div>
      )}

      {!loading && section === "resources" && (
        <section className="grid gap-5 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <div className="space-y-3">
            <div className="flex items-center justify-between"><h3 className="text-sm font-semibold text-white">{resourceForm?.id ? "Edit resource" : "Add a resource"}</h3>{resourceForm && <button type="button" onClick={() => setResourceForm(null)} aria-label="Cancel resource editing" className="text-slate-400 hover:text-white"><X size={17} /></button>}</div>
            <form onSubmit={event => { event.preventDefault(); if (resourceForm) void save("resource", resourceForm) }} className="space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-4">
              <label className="block"><span className={labelClass}>Title</span><input required maxLength={180} value={resourceForm?.title ?? ""} onChange={event => setResourceForm({ ...(resourceForm ?? blankResource), title: event.target.value })} className={inputClass} /></label>
              <label className="block"><span className={labelClass}>School or institution</span><input required maxLength={180} value={resourceForm?.school ?? blankResource.school} onChange={event => setResourceForm({ ...(resourceForm ?? blankResource), school: event.target.value })} placeholder="e.g. University of Lagos" className={inputClass} /></label>
              <label className="block"><span className={labelClass}>Description</span><textarea rows={2} value={resourceForm?.description ?? ""} onChange={event => setResourceForm({ ...(resourceForm ?? blankResource), description: event.target.value })} className={inputClass} /></label>
              <label className="block"><span className={labelClass}>Course code (optional)</span><input value={resourceForm?.course_code ?? ""} onChange={event => setResourceForm({ ...(resourceForm ?? blankResource), course_code: event.target.value })} className={inputClass} /></label>
              <div className="grid grid-cols-2 gap-3">
                <label><span className={labelClass}>Category</span><input required value={resourceForm?.category ?? ""} onChange={event => setResourceForm({ ...(resourceForm ?? blankResource), category: event.target.value })} className={inputClass} /></label>
                <label><span className={labelClass}>File type</span><select value={resourceForm?.file_type ?? "pdf"} onChange={event => setResourceForm({ ...(resourceForm ?? blankResource), file_type: event.target.value })} className={selectClass}><option value="pdf">PDF</option><option value="document">Document</option><option value="past_question">Past question</option><option value="study_guide">Study guide</option><option value="video">Video</option><option value="link">Link</option><option value="other">Other</option></select></label>
              </div>
              <label className="block"><span className={labelClass}>Resource URL</span><input required type="text" placeholder="https://... or /api/media/..." value={resourceForm?.resource_url ?? ""} onChange={event => setResourceForm({ ...(resourceForm ?? blankResource), resource_url: event.target.value })} className={inputClass} /></label>
              <label className="block rounded-xl border border-dashed border-cyan-500/30 bg-cyan-400/5 p-3">
                <span className={labelClass}>Or upload a PDF / study image directly</span>
                <input type="file" accept=".pdf,application/pdf,image/jpeg,image/png,image/webp" disabled={uploadingResource} className="mt-2 block w-full text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-cyan-400 file:px-3 file:py-2 file:font-bold file:text-slate-950"
                  onChange={async event => {
                    const file=event.target.files?.[0]
                    if(!file)return
                    const resource=resourceForm??blankResource
                    if(!resource.title.trim()){
                      setError("Enter a resource title before uploading so the file has a descriptive name.")
                      event.target.value=""
                      return
                    }
                    setUploadingResource(true);setError("")
                    try {
                      const stored=await uploadToMediaStorage(namedStudyUpload(file, resource),"study")
                      setResourceForm(form=>({... (form??blankResource),resource_url:stored.url,
                        file_type:resource.file_type==="past_question"||resource.file_type==="study_guide"?resource.file_type:file.type==="application/pdf"?"pdf":"document"}))
                      setMessage(stored.backupPending?"Uploaded to primary storage; backup will need retry.":"File uploaded to both storage providers.")
                    }catch(error){setError(error instanceof Error?error.message:"File upload failed")}
                    finally {setUploadingResource(false);event.target.value=""}
                  }} />
                <p className="mt-2 text-xs text-slate-400">PDF up to 35 MB, image up to 10 MB. The title and course code determine the filename.</p>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label><span className={labelClass}>Department</span><input required value={resourceForm?.department ?? ""} onChange={event => setResourceForm({ ...(resourceForm ?? blankResource), department: event.target.value })} className={inputClass} /></label>
                <label><span className={labelClass}>Level</span><input required value={resourceForm?.level ?? ""} onChange={event => setResourceForm({ ...(resourceForm ?? blankResource), level: event.target.value })} className={inputClass} /></label>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-300"><input type="checkbox" checked={resourceForm?.is_published ?? false} onChange={event => setResourceForm({ ...(resourceForm ?? blankResource), is_published: event.target.checked })} className="accent-cyan-400" />Published in student library</label>
              <button disabled={saving||uploadingResource} className="inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-400 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"><Check size={15} />{saving||uploadingResource ? "Working…" : resourceForm?.id ? "Save changes" : "Add resource"}</button>
            </form>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Study resources <span className="ml-1 text-xs font-normal text-slate-500">({data.resources.length})</span></h3>
              <button type="button" onClick={() => setResourceForm({ ...blankResource })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-500"><Plus size={14} /> New resource</button>
            </div>
            {data.resources.map(resource => (
              <article key={resource.id} className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0"><h4 className="font-medium text-white">{resource.title}</h4><p className="mt-1 text-xs text-cyan-200">{resource.school}</p><p className="mt-1 text-xs text-slate-400">{resource.course_code ? `${resource.course_code} · ` : ""}{resource.category} · {resource.department} · {resource.level}</p><a href={resource.resource_url} target="_blank" rel="noopener noreferrer" className="mt-2 block truncate text-xs text-cyan-300 underline underline-offset-2">{resource.resource_url}</a></div>
                  <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${resource.is_published ? "bg-emerald-950 text-emerald-300" : "bg-slate-800 text-slate-400"}`}>{resource.is_published ? "Published" : "Draft"}</span>
                </div>
                <div className="mt-3 flex gap-4 border-t border-slate-800 pt-2.5">
                  <button type="button" onClick={() => setResourceForm({ ...resource })} className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-300"><Pencil size={13} /> Edit</button>
                  <button type="button" onClick={() => void save("resource", { ...resource, is_published: !resource.is_published })} className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-300">{resource.is_published ? <EyeOff size={13} /> : <Eye size={13} />}{resource.is_published ? "Unpublish" : "Publish"}</button>
                  <button type="button" onClick={() => void remove("resource", resource.id, resource.title)} className="ml-auto inline-flex items-center gap-1.5 text-xs text-rose-400 hover:text-rose-300"><Trash2 size={13} /> Delete</button>
                </div>
              </article>
            ))}
            {!data.resources.length && <p className="rounded-xl border border-dashed border-slate-700 px-4 py-8 text-center text-sm text-slate-500">No resources added yet.</p>}
          </div>
        </section>
      )}
    </div>
  )
}
