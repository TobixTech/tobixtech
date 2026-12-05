"use client"

import {uploadToMediaStorage} from "@/lib/media/client"
import { namedStudyUpload } from "@/lib/media/study-filename"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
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
const actionClass = "inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-slate-400 hover:text-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
const selectionLimit = 50
type BulkKind = "exam" | "resource"
type PublishFilter = "all" | "unpublished" | "published"
type FreezeFilter = "all" | "frozen" | "unfrozen"
type BulkResult = {
  updated: string[]
  skipped: { id: string; reason: string }[]
  paired?: { exam_id: string; resource_id: string }[]
}

function canSelectResource(resource: Resource) {
  return !resource.is_published && (
    /^https?:\/\/[^\s/]+[^\s]*$/i.test(resource.resource_url) ||
    /^\/api\/media\/[0-9a-f-]{36}$/i.test(resource.resource_url) ||
    /^\/study-resources\/guides\/[a-z0-9-]+$/i.test(resource.resource_url)
  )
}

function patchById<U extends { id: string }>(records: U[], record: U, addToFront = true) {
  return records.some(item => item.id === record.id)
    ? records.map(item => item.id === record.id ? record : item)
    : addToFront ? [record, ...records] : [...records, record]
}

function adjustQuestionCounts(exams: Exam[], newExamId?: string, oldExamId?: string) {
  if (newExamId === oldExamId) return exams
  return exams.map(exam => {
    const delta = (exam.id === newExamId ? 1 : 0) - (exam.id === oldExamId ? 1 : 0)
    return delta ? { ...exam, total_questions: Math.max(0, exam.total_questions + delta) } : exam
  })
}

function SelectionToolbar({
  name, count, eligible, busy, publishing, onSelect, onClear, onPublish,
}: {
  name: "exams" | "resources"
  count: number
  eligible: number
  busy: boolean
  publishing: boolean
  onSelect: () => void
  onClear: () => void
  onPublish: () => void
}) {
  const description = name === "exams"
    ? "Publish drafts with at least two questions. Linked study guides go live with their CBTs. Freeze stays unchanged."
    : "Publish drafts with a valid link. A paired study guide and CBT go live together."
  return (
    <div className="space-y-2 rounded-xl border border-cyan-700/40 bg-cyan-950/20 p-3" aria-label={`Bulk publish ${name}`} aria-busy={publishing}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="font-semibold text-cyan-100" aria-live="polite">{count} selected</p>
        <p className="text-xs text-slate-400">{eligible} eligible draft{eligible === 1 ? "" : "s"} in this view</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onSelect} disabled={busy || eligible === 0} className="min-h-11 rounded-lg border border-slate-700 px-3 text-xs font-semibold text-slate-200 hover:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-50">
          {eligible > selectionLimit ? `Select first ${selectionLimit} visible drafts` : "Select visible drafts"}
        </button>
        <button type="button" onClick={onClear} disabled={busy || count === 0} className={actionClass}>Clear selection</button>
        <button type="button" onClick={onPublish} disabled={busy || count === 0} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-cyan-400 px-3 text-xs font-bold text-slate-950 hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50">
          {publishing ? <Loader2 size={15} className="animate-spin" /> : <Eye size={15} />}
          {publishing ? "Publishing…" : `Publish selected${count ? ` (${count})` : ""}`}
        </button>
      </div>
      <p className="text-xs text-slate-400">{eligible > selectionLimit ? `Up to ${selectionLimit} items per publish. Filter to select a smaller group. ` : ""}{description}</p>
    </div>
  )
}

function DraftCheckbox({ title, enabled, checked, onChange, caption }:{
  title: string
  enabled: boolean
  checked: boolean
  onChange: (checked: boolean) => void
  caption: string
}) {
  return (
    <label className={`flex min-h-11 w-fit items-center gap-2 rounded-lg px-2 text-xs ${enabled ? "cursor-pointer font-medium text-cyan-200 hover:bg-cyan-400/10" : "text-slate-400"}`}>
      <input
        type="checkbox"
        aria-label={`Select ${title}`}
        checked={checked}
        disabled={!enabled}
        onChange={event => onChange(event.currentTarget.checked)}
        className="size-4 shrink-0 accent-cyan-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:opacity-40"
      />
      <span>{caption}</span>
    </label>
  )
}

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

function QuestionFileImporter({ exam, disabled, onStateChange, onImported }: {
  exam: Exam
  disabled: boolean
  onStateChange: (importing: boolean) => void
  onImported: (result: { imported: number; course_code?: string }) => void
}) {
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
    if (disabled) return
    setImporting(true)
    onStateChange(true)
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
      onImported(result)
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : "Unable to import questions.")
    } finally {
      setImporting(false)
      onStateChange(false)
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
      {questions.length > 0 && <button type="button" onClick={() => void importQuestions()} disabled={disabled || importing || exam.published} className="inline-flex h-9 items-center gap-2 rounded-lg bg-cyan-400 px-3 text-xs font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"><Check size={14} />{importing ? "Importing…" : `Import ${questions.length} questions`}</button>}
    </div>
  )
}

export function LearningLibraryTab() {
  const [section, setSection] = useState<"exams" | "resources" | "courses">("courses")
  const [data, setData] = useState<LibraryData>({ exams: [], questions: [], resources: [],course_catalog:[] })
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [importingQuestions, setImportingQuestions] = useState(false)
  const importLock = useRef(false)
  const [bankStates, setBankStates] = useState<Record<string, { loading: boolean; error: string }>>({})
  const loadedBanks = useRef(new Set<string>())
  const latestBankRequest = useRef(new Map<string, object>())
  const [questionDeepLink, setQuestionDeepLink] = useState<{ examId: string; questionId: string } | null>(null)
  const [removing, setRemoving] = useState(false)
  const [bulkKind, setBulkKind] = useState<BulkKind | null>(null)
  const [bulkSkips, setBulkSkips] = useState<{ kind: BulkKind; items: { id: string; title: string; reason: string }[] } | null>(null)
  const [examSelection, setExamSelection] = useState<Set<string>>(() => new Set())
  const [resourceSelection, setResourceSelection] = useState<Set<string>>(() => new Set())
  const mutationLock = useRef(false)
  const refreshLock = useRef(false)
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
  const [examStatus, setExamStatus] = useState<PublishFilter>("all")
  const [examFreeze, setExamFreeze] = useState<FreezeFilter>("all")
  const [resourceSearch, setResourceSearch] = useState("")
  const [resourceStatus, setResourceStatus] = useState<PublishFilter>("all")
  const [resourceSort, setResourceSort] = useState<"recent" | "course" | "title">("recent")
  const busy = loading || refreshing || saving || freezing || removing || importingQuestions || bulkKind !== null
  const clearExamSelection = () => setExamSelection(new Set())
  const clearResourceSelection = () => setResourceSelection(new Set())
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
    if (saving || importLock.current || (questionForm && questionForm.exam_id !== examId && !window.confirm("Discard this question edit?"))) return
    if (questionForm?.exam_id !== examId) setQuestionForm(null)
    if (trigger) lastExamButton.current = trigger
    setSelectedExam(examId)
    setMobileQuestions(true)
    setFocusTarget("questions")
  }

  function backToExams() {
    if (saving || importLock.current || (questionForm && !window.confirm("Discard this question edit?"))) return
    setQuestionForm(null)
    setMobileQuestions(false)
    setFocusTarget("exams")
  }

  function openQuestionForm(question: QuestionForm) {
    if (saving || importLock.current || (questionForm && !window.confirm("Discard this question edit?"))) return
    setQuestionForm(question)
    setMobileQuestions(true)
    setFocusTarget("form")
  }

  const loadExamQuestions = useCallback(async (examId: string, force = false) => {
    if (!examId || (!force && (loadedBanks.current.has(examId) || latestBankRequest.current.has(examId)))) return
    const request = {}
    latestBankRequest.current.set(examId, request)
    setBankStates(current => ({ ...current, [examId]: { loading: true, error: "" } }))
    try {
      const result = await requestLibrary(`/api/admin/learning-library?exam_id=${encodeURIComponent(examId)}`) as { questions?: Question[] }
      if (latestBankRequest.current.get(examId) !== request) return
      if (!Array.isArray(result.questions) || result.questions.some(question => !question?.id || question.exam_id !== examId)) {
        throw new Error("The server returned unexpected question records")
      }
      const questions = [...new Map(result.questions.map(question => [question.id, question])).values()]
      loadedBanks.current.add(examId)
      setData(current => ({
        ...current,
        exams: current.exams.map(exam => exam.id === examId ? { ...exam, total_questions: questions.length } : exam),
        questions: [...current.questions.filter(question => question.exam_id !== examId), ...questions],
      }))
      setBankStates(current => ({ ...current, [examId]: { loading: false, error: "" } }))
    } catch (err) {
      if (latestBankRequest.current.get(examId) !== request) return
      setBankStates(current => ({
        ...current,
        [examId]: { loading: false, error: err instanceof Error ? err.message : "Unable to load questions" },
      }))
    } finally {
      if (latestBankRequest.current.get(examId) === request) latestBankRequest.current.delete(examId)
    }
  }, [])

  const load = useCallback(async (background = false) => {
    if (refreshLock.current || mutationLock.current || importLock.current) return
    refreshLock.current = true
    if (background) setRefreshing(true)
    else setLoading(true)
    setError("")
    try {
      const result = await requestLibrary("/api/admin/learning-library?scope=summary") as LibraryData
      const examIds = new Set(result.exams.map(exam => exam.id))
      // The summary contains no question bodies. Keep valid cached banks in place.
      setData(current => ({
        ...result,
        questions: current.questions.filter(question => examIds.has(question.exam_id)),
        course_catalog: result.course_catalog ?? [],
      }))
      setSelectedExam(current => examIds.has(current) ? current : "")
      if (!handledExamLink.current) {
        handledExamLink.current = true
        const params = new URLSearchParams(window.location.search)
        const requestedExam = params.get("exam_id")
        const requestedQuestion = params.get("question_id")
        if (requestedQuestion) {
          const location = await requestLibrary(`/api/admin/learning-library?question_id=${encodeURIComponent(requestedQuestion)}`) as { exam_id?: string | null }
          if (!location.exam_id || !examIds.has(location.exam_id)) throw new Error("The linked question could not be found.")
          setQuestionDeepLink({ examId: location.exam_id, questionId: requestedQuestion })
          setSelectedExam(location.exam_id)
          setSection("exams")
          setMobileQuestions(true)
          setFocusTarget("questions")
        } else if (requestedExam && examIds.has(requestedExam)) {
          setSelectedExam(requestedExam)
          setSection("exams")
          setMobileQuestions(true)
          setFocusTarget("questions")
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load the learning library")
    } finally {
      refreshLock.current = false
      setRefreshing(false)
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])
  useEffect(() => {
    if (!loading && section === "exams" && selectedExam) void loadExamQuestions(selectedExam)
  }, [loadExamQuestions, loading, section, selectedExam])
  useEffect(() => {
    if (!questionDeepLink || selectedExam !== questionDeepLink.examId || !loadedBanks.current.has(questionDeepLink.examId)) return
    const question = data.questions.find(item => item.id === questionDeepLink.questionId)
    setQuestionDeepLink(null)
    if (!question) {
      setError("The linked question could not be found.")
      return
    }
    setQuestionForm({ ...question })
    setMobileQuestions(true)
    setFocusTarget("form")
    const params = new URLSearchParams(window.location.search)
    params.delete("question_id")
    window.history.replaceState(null, "", window.location.pathname + (params.toString() ? "?" + params.toString() : "") + window.location.hash)
  }, [data.questions, questionDeepLink, selectedExam])

  async function refreshLibrary() {
    await load(true)
    if (section === "exams" && selectedExam) await loadExamQuestions(selectedExam, true)
  }

  function beginMutation() {
    if (loading || mutationLock.current || refreshLock.current || importLock.current) return false
    mutationLock.current = true
    setError("")
    setMessage("")
    setBulkSkips(null)
    return true
  }

  async function save(action: "exam" | "question" | "resource", payload: Record<string, unknown>, closeForm = true) {
    if (!beginMutation()) return
    setSaving(true)
    try {
      const result = await requestLibrary("/api/admin/learning-library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      })
      if (action === "exam") {
        const exam = result.exam as Exam | undefined
        if (!exam?.id) throw new Error("The server did not confirm the exam update. Refresh to check its status.")
        setData(current => ({ ...current, exams: patchById(current.exams, exam) }))
        if (exam.published) setExamSelection(current => new Set([...current].filter(id => id !== exam.id)))
        if (closeForm) setExamForm(null)
        else setExamForm(form => form?.id === exam.id ? { ...form, published: exam.published } : form)
      } else if (action === "resource") {
        const resource = result.resource as Resource | undefined
        if (!resource?.id) throw new Error("The server did not confirm the resource update. Refresh to check its status.")
        setData(current => ({ ...current, resources: patchById(current.resources, resource) }))
        if (resource.is_published) setResourceSelection(current => new Set([...current].filter(id => id !== resource.id)))
        if (closeForm) setResourceForm(null)
        else setResourceForm(form => form?.id === resource.id ? { ...form, is_published: resource.is_published } : form)
      } else {
        const question = result.question as Question | undefined
        if (!question?.id) throw new Error("The server did not confirm the question update. Refresh to check its status.")
        setData(current => ({
          ...current,
          exams: adjustQuestionCounts(current.exams, question.exam_id, current.questions.find(item => item.id === question.id)?.exam_id),
          questions: patchById(current.questions, question, false),
        }))
        if (closeForm) setQuestionForm(null)
      }
      setMessage(action === "exam" ? "Exam saved." : action === "question" ? "Question saved." : "Resource saved.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save this record")
    } finally {
      mutationLock.current = false
      setSaving(false)
    }
  }

  async function remove(entity: "exam" | "question" | "resource", id: string, title: string) {
    if (busy || !window.confirm(`Delete "${title}"? This action cannot be undone.`) || !beginMutation()) return
    setRemoving(true)
    try {
      await requestLibrary(`/api/admin/learning-library?entity=${entity}&id=${encodeURIComponent(id)}`, { method: "DELETE" })
      if (entity === "exam") {
        loadedBanks.current.delete(id)
        latestBankRequest.current.delete(id)
        setBankStates(current => {
          const next = { ...current }
          delete next[id]
          return next
        })
        setData(current => ({ ...current, exams: current.exams.filter(exam => exam.id !== id), questions: current.questions.filter(question => question.exam_id !== id) }))
        setExamSelection(current => new Set([...current].filter(value => value !== id)))
        if (selectedExam === id) {
          setSelectedExam("")
          setMobileQuestions(false)
        }
        setExamForm(form => form?.id === id ? null : form)
        setQuestionForm(form => form?.exam_id === id ? null : form)
      } else if (entity === "resource") {
        setData(current => ({ ...current, resources: current.resources.filter(resource => resource.id !== id) }))
        setResourceSelection(current => new Set([...current].filter(value => value !== id)))
        setResourceForm(form => form?.id === id ? null : form)
      } else {
        setData(current => ({
          ...current,
          questions: current.questions.filter(question => question.id !== id),
          exams: adjustQuestionCounts(current.exams, undefined, current.questions.find(question => question.id === id)?.exam_id),
        }))
        setQuestionForm(form => form?.id === id ? null : form)
      }
      setMessage("Record deleted.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete this record")
    } finally {
      mutationLock.current = false
      setRemoving(false)
    }
  }

  async function setFreeze(payload: { semester?: "first" | "second"; examId?: string }, frozen: boolean) {
    if (!beginMutation()) return
    setFreezing(true)
    try {
      await requestLibrary("/api/admin/learning-library/freeze", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, frozen }),
      })
      setData(current => ({
        ...current,
        exams: current.exams.map(exam =>
          (payload.examId ? exam.id === payload.examId : exam.semester === payload.semester)
            ? { ...exam, is_frozen: frozen } : exam
        ),
      }))
      setExamForm(form => form && (payload.examId ? form.id === payload.examId : form.semester === payload.semester) ? { ...form, is_frozen: frozen } : form)
      setMessage(frozen ? "Exams frozen successfully." : "Exams unfrozen successfully.")
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to update freeze status") }
    finally { mutationLock.current = false; setFreezing(false) }
  }

  async function publishSelected(kind: BulkKind, records: { id: string; title: string }[]) {
    if (records.length === 0 || records.length > selectionLimit || !beginMutation()) return
    const labels = new Map(records.map(record => [record.id, record.title]))
    setBulkKind(kind)
    try {
      const result = await requestLibrary("/api/admin/learning-library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "bulk_publish", kind, ids: [...labels.keys()] }),
      }) as BulkResult
      if (!Array.isArray(result.updated) || !Array.isArray(result.skipped)) {
        throw new Error("The server returned an unexpected publish result. Refresh to check which items are live.")
      }
      const updated = new Set(result.updated.filter(id => labels.has(id)))
      const reasons = new Map(result.skipped.filter(item => item && labels.has(item.id)).map(item => [item.id, item.reason]))
      const skipped = records.filter(record => !updated.has(record.id)).map(record => ({
        ...record, reason: reasons.get(record.id) || "The server did not confirm publication. Refresh before trying again.",
      }))
      const publishedExams = new Set<string>(kind === "exam" ? updated : [])
      const publishedResources = new Set<string>(kind === "resource" ? updated : [])
      const paired = new Set<string>()
      if (Array.isArray(result.paired)) {
        for (const pair of result.paired) {
          if (!pair || typeof pair.exam_id !== "string" || typeof pair.resource_id !== "string"
            || !updated.has(kind === "exam" ? pair.exam_id : pair.resource_id)) continue
          publishedExams.add(pair.exam_id)
          publishedResources.add(pair.resource_id)
          paired.add(pair.exam_id + ":" + pair.resource_id)
        }
      }
      setData(current => ({
        ...current,
        exams: current.exams.map(exam => publishedExams.has(exam.id) ? { ...exam, published: true } : exam),
        resources: current.resources.map(resource => publishedResources.has(resource.id) ? { ...resource, is_published: true } : resource),
      }))
      setExamSelection(current => new Set([...current].filter(id => !publishedExams.has(id))))
      setResourceSelection(current => new Set([...current].filter(id => !publishedResources.has(id))))
      setExamForm(form => form?.id && publishedExams.has(form.id) ? { ...form, published: true } : form)
      setResourceForm(form => form?.id && publishedResources.has(form.id) ? { ...form, is_published: true } : form)
      if (skipped.length) setBulkSkips({ kind, items: skipped })
      if (updated.size) {
        const label = kind === "exam" ? updated.size === 1 ? "exam" : "exams" : updated.size === 1 ? "resource" : "resources"
        const companion = kind === "exam" ? paired.size === 1 ? "study guide" : "study guides" : paired.size === 1 ? "CBT" : "CBTs"
        setMessage(`Published ${updated.size} ${label}${paired.size ? ` and ${paired.size} linked ${companion}` : ""}.`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to publish the selected items")
    } finally {
      mutationLock.current = false
      setBulkKind(null)
    }
  }

  function toggleDraft(kind: BulkKind, id: string, checked: boolean) {
    const change = kind === "exam" ? setExamSelection : setResourceSelection
    change(current => {
      const next = new Set(current)
      if (!checked) next.delete(id)
      else if (next.size < selectionLimit) next.add(id)
      return next
    })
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
  const questionCounts = useMemo(() => {
    const result = new Map<string, number>()
    for (const question of data.questions) result.set(question.exam_id, (result.get(question.exam_id) ?? 0) + 1)
    return result
  }, [data.questions])
  const currentQuestions = useMemo(() => data.questions.filter(question => question.exam_id === selectedExam), [data.questions, selectedExam])
  const currentExam = data.exams.find(exam => exam.id === selectedExam)
  const currentBankLoaded = Boolean(currentExam && loadedBanks.current.has(currentExam.id))
  const currentBankState = currentExam ? bankStates[currentExam.id] : undefined
  const bankWaiting = Boolean(currentExam && (currentBankState?.loading || (!currentBankLoaded && !currentBankState?.error)))
  const examNeedle = examSearch.trim().toLowerCase()
  const resourceNeedle = resourceSearch.trim().toLowerCase()
  const visibleExams = data.exams.filter(exam =>
    [exam.title, exam.course_code, exam.department, exam.level, exam.subject].join(" ").toLowerCase().includes(examNeedle) &&
    (examStatus === "all" || exam.published === (examStatus === "published")) &&
    (examFreeze === "all" || exam.is_frozen === (examFreeze === "frozen"))
  )
  const visibleResources = data.resources.filter(resource =>
    [resource.title, resource.course_code, resource.category, resource.department, resource.level].join(" ").toLowerCase().includes(resourceNeedle) &&
    (resourceStatus === "all" || resource.is_published === (resourceStatus === "published"))
  )
  if (examSort === "course") visibleExams.sort((a, b) =>
    (a.course_code || a.title).localeCompare(b.course_code || b.title, undefined, { numeric: true }) || a.title.localeCompare(b.title)
  )
  if (examSort === "questions") visibleExams.sort((a, b) => b.total_questions - a.total_questions || a.title.localeCompare(b.title))
  if (resourceSort === "course") visibleResources.sort((a, b) =>
    (a.course_code || a.title).localeCompare(b.course_code || b.title, undefined, { numeric: true }) || a.title.localeCompare(b.title)
  )
  if (resourceSort === "title") visibleResources.sort((a, b) => a.title.localeCompare(b.title))
  const eligibleExams = visibleExams.filter(exam => !exam.published && (loadedBanks.current.has(exam.id) ? questionCounts.get(exam.id) ?? 0 : exam.total_questions) >= 2)
  const eligibleResources = visibleResources.filter(canSelectResource)
  const selectedExams = eligibleExams.filter(exam => examSelection.has(exam.id))
  const selectedResources = eligibleResources.filter(resource => resourceSelection.has(resource.id))
  useEffect(() => {
    const validExams = new Set(data.exams.filter(exam => !exam.published && (loadedBanks.current.has(exam.id) ? questionCounts.get(exam.id) ?? 0 : exam.total_questions) >= 2).map(exam => exam.id))
    const validResources = new Set(data.resources.filter(canSelectResource).map(resource => resource.id))
    setExamSelection(current => [...current].every(id => validExams.has(id)) ? current : new Set([...current].filter(id => validExams.has(id))))
    setResourceSelection(current => [...current].every(id => validResources.has(id)) ? current : new Set([...current].filter(id => validResources.has(id))))
  }, [data.exams, data.resources, questionCounts])

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Learning Library</h2>
          <p className="mt-1 text-xs text-slate-400">Manage exam papers, questions, and published study materials.</p>
        </div>
        <button type="button" onClick={() => void refreshLibrary()} disabled={busy} className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-700 px-3 text-xs font-semibold text-slate-300 hover:border-cyan-500 hover:text-white disabled:opacity-50">
          <RefreshCw size={14} className={loading || refreshing ? "animate-spin" : ""} />
          {refreshing ? "Refreshing…" : "Refresh"}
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
      {bulkSkips && (bulkSkips.kind === "exam" ? section === "exams" : section === "resources") && (
        <div role="status" className="space-y-2 rounded-xl border border-amber-900 bg-amber-950/40 p-4 text-sm text-amber-100">
          <p className="font-semibold">{bulkSkips.items.length} selected item{bulkSkips.items.length === 1 ? " was" : "s were"} not published</p>
          <ul className="max-h-48 list-disc space-y-1 overflow-y-auto pl-5 text-xs">
            {bulkSkips.items.map(item => <li key={item.id}><span className="font-semibold">{item.title}:</span> {item.reason}</li>)}
          </ul>
          <p className="text-xs text-amber-200">Items still eligible remain selected. Fix the listed issues, then try again.</p>
        </div>
      )}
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
                return <div key={semester} className="rounded-2xl border border-cyan-600/25 bg-slate-950 p-4"><div className="flex items-center justify-between gap-2"><div><p className="text-sm font-semibold capitalize text-white">{semester} semester</p><p className="mt-1 text-xs text-slate-400">{semesterExams.length} exams · {semesterExams.filter(e=>e.is_frozen).length} frozen</p></div>{allFrozen?<Snowflake size={25} className="animate-pulse text-cyan-300"/>:<Sun size={25} className="text-amber-300"/>}</div><button type="button" disabled={busy||semesterExams.length===0} onClick={()=>void setFreeze({semester},!allFrozen)} className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 text-xs font-bold text-cyan-200 hover:bg-cyan-400/20 disabled:opacity-40">{allFrozen?<Sun size={15}/>:<Snowflake size={15}/>} {allFrozen?"Unfreeze semester":"Freeze semester"}</button></div>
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
                <p className="text-sm text-slate-300">{examForm.published ? "Published on Exam Practice" : "Draft. Save your changes, then use Publish on the exam card."}</p>
                <button disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-400 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"><Check size={15} />{saving ? "Saving…" : "Save exam"}</button>
              </form>
            )}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <label className="col-span-2 min-w-0 sm:col-span-3"><span className={labelClass}>Find an exam</span><input type="search" value={examSearch} onChange={event => { setExamSearch(event.target.value); clearExamSelection() }} placeholder="Course code, department, or level" className={inputClass} /></label>
              <label><span className={labelClass}>Publication</span><select value={examStatus} onChange={event => { setExamStatus(event.target.value as PublishFilter); clearExamSelection() }} className={selectClass}><option value="all">All statuses</option><option value="unpublished">Unpublished</option><option value="published">Published</option></select></label>
              <label><span className={labelClass}>Freeze status</span><select value={examFreeze} onChange={event => { setExamFreeze(event.target.value as FreezeFilter); clearExamSelection() }} className={selectClass}><option value="all">All exams</option><option value="frozen">Frozen</option><option value="unfrozen">Unfrozen</option></select></label>
              <label className="col-span-2 sm:col-span-1"><span className={labelClass}>Sort exams</span><select value={examSort} onChange={event => setExamSort(event.target.value as typeof examSort)} className={selectClass}><option value="recent">Newest first</option><option value="course">Course code or title</option><option value="questions">Most questions</option></select></label>
            </div>
            <SelectionToolbar name="exams" count={selectedExams.length} eligible={eligibleExams.length} busy={busy} publishing={bulkKind === "exam"}
              onSelect={() => setExamSelection(new Set(eligibleExams.slice(0, selectionLimit).map(exam => exam.id)))}
              onClear={clearExamSelection} onPublish={() => void publishSelected("exam", selectedExams)} />
            {visibleExams.map(exam => {
              const canSelect = !exam.published && (loadedBanks.current.has(exam.id) ? questionCounts.get(exam.id) ?? 0 : exam.total_questions) >= 2
              const checked = canSelect && examSelection.has(exam.id)
              return (
              <article key={exam.id} className={`rounded-xl border p-3.5 transition ${checked || selectedExam === exam.id ? "border-cyan-700 bg-cyan-950/20" : "border-slate-800 bg-slate-900/70"}`}>
                {!exam.published && (
                  <DraftCheckbox title={exam.title} enabled={canSelect && !busy && (checked || selectedExams.length < selectionLimit)}
                    checked={checked} onChange={value => toggleDraft("exam", exam.id, value)}
                    caption={canSelect ? "Select draft" : "Not eligible: at least 2 questions required"} />
                )}
                <button type="button" onClick={event => openQuestions(exam.id, event.currentTarget)} aria-controls="learning-library-questions" className="min-h-11 w-full scroll-mt-24 text-left">
                  <div className="flex flex-wrap items-start justify-between gap-2"><h4 className="min-w-0 break-words font-medium text-white">{exam.title}</h4><div className="flex flex-wrap gap-1"><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${exam.published ? "bg-emerald-950 text-emerald-300" : "bg-slate-800 text-slate-400"}`}>{exam.published ? "Published" : "Draft"}</span>{exam.is_frozen && <span className="rounded-full bg-cyan-950 px-2 py-1 text-[10px] font-semibold text-cyan-300">❄ Frozen</span>}</div></div>
                  <p className="mt-1 text-xs text-cyan-200">{exam.school}</p>
                  <p className="mt-1 text-xs text-slate-400">{exam.department} · {exam.level} · {exam.course_code ? `${exam.course_code} · ` : ""}{exam.subject}</p>
                  <p className="mt-2 text-[11px] text-slate-500">{exam.total_questions} questions · {exam.duration_minutes} min</p>
                  <span className="mt-2 inline-block text-xs font-semibold text-cyan-300">Open question editor</span>
                </button>
                <div className="mt-3 flex flex-wrap gap-1 border-t border-slate-800 pt-2.5">
                  <button type="button" disabled={busy} onClick={() => { setMobileQuestions(false); setExamForm({ ...exam }) }} className={actionClass}><Pencil size={13} /> Edit</button>
                  <button type="button" disabled={busy} onClick={() => exam.published
                    ? void save("exam", { ...exam, published: false }, false)
                    : void publishSelected("exam", [exam])} className={actionClass}>{exam.published ? <EyeOff size={13} /> : <Eye size={13} />}{exam.published ? "Unpublish" : "Publish"}</button>
                  <button type="button" disabled={busy} onClick={() => void setFreeze({examId:exam.id},!exam.is_frozen)} className={actionClass}>{exam.is_frozen ? <Sun size={13}/> : <Snowflake size={13}/>} {exam.is_frozen ? "Unfreeze" : "Freeze"}</button>
                  <button type="button" disabled={busy} onClick={() => void remove("exam", exam.id, exam.title)} className={actionClass + " ml-auto text-rose-400 hover:text-rose-300"}><Trash2 size={13} /> Delete</button>
                </div>
              </article>
              )
            })}
            {!!data.exams.length && !visibleExams.length && <p className="rounded-xl border border-dashed border-slate-700 p-4 text-sm text-slate-400">No exam papers match these filters.</p>}
            {!data.exams.length && <p className="rounded-xl border border-dashed border-slate-700 px-4 py-8 text-center text-sm text-slate-500">No exam papers yet. Create one to start adding questions.</p>}
          </section>

          <section id="learning-library-questions" className={`min-w-0 space-y-3 ${mobileQuestions && currentExam ? "" : "hidden xl:block"}`}>
            <button type="button" onClick={backToExams} disabled={busy} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-700 px-3 text-sm font-medium text-cyan-200 xl:hidden"><ArrowLeft size={16} /> Back to exams</button>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0"><h3 ref={questionsHeading} tabIndex={-1} className="scroll-mt-24 text-sm font-semibold text-white">Questions</h3><p className="mt-1 text-xs text-slate-500">{currentExam ? `For ${currentExam.title} · ${currentExam.total_questions} total questions` : "Select an exam paper first"}</p></div>
              <button type="button" disabled={!currentBankLoaded || bankWaiting || busy} onClick={() => openQuestionForm(blankQuestion(selectedExam))} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-500 disabled:opacity-40"><Plus size={14} /> Add question</button>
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
                <button disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-400 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"><Check size={15} />{saving ? "Saving…" : "Save question"}</button>
              </form>
            )}
            {bankWaiting && <p role="status" className="flex items-center gap-2 rounded-xl border border-slate-800 p-3 text-sm text-slate-300"><Loader2 size={15} className="animate-spin" />Loading questions for this exam…</p>}
            {currentExam && currentBankState?.error && (
              <div role="alert" className="space-y-2 rounded-xl border border-rose-900 bg-rose-950/40 p-3 text-sm text-rose-200">
                <p>{currentBankState.error}</p>
                <button type="button" disabled={busy} onClick={() => void loadExamQuestions(currentExam.id, true)} className={actionClass}>Retry loading questions</button>
              </div>
            )}
            {currentExam && currentBankLoaded && (
              <QuestionFileImporter
                key={currentExam.id}
                exam={currentExam}
                disabled={busy || bankWaiting}
                onStateChange={value => { importLock.current = value; setImportingQuestions(value) }}
                onImported={result => {
                  setData(current => ({
                    ...current,
                    exams: current.exams.map(exam => exam.id === currentExam.id ? {
                      ...exam, total_questions: exam.total_questions + result.imported,
                      course_code: result.course_code || exam.course_code,
                    } : exam),
                  }))
                  setError("")
                  setMessage("Question file imported. Refreshing this exam's question bank.")
                  void loadExamQuestions(currentExam.id, true)
                }}
              />
            )}
            {currentQuestions.map((question, index) => (
              <article key={question.id} className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="flex items-start gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold text-cyan-300">{index + 1}</span><div className="min-w-0 flex-1"><p className="whitespace-pre-wrap text-sm font-medium text-white">{question.question_text}</p><p className="mt-2 text-xs text-slate-400">Correct: <span className="font-semibold uppercase text-emerald-300">{question.correct_option}</span> · {question.difficulty}{question.topic ? ` · ${question.topic}` : ""}</p></div></div>
                <div className="mt-3 flex justify-end gap-4 border-t border-slate-800 pt-2.5">
                  <button type="button" disabled={busy || bankWaiting} onClick={() => openQuestionForm({ ...question })} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-cyan-200 hover:text-cyan-300"><Pencil size={13} /> Edit question</button>
                  <button type="button" disabled={busy || bankWaiting} onClick={() => void remove("question", question.id, question.question_text.slice(0, 80))} className="inline-flex items-center gap-1.5 text-xs text-rose-400 hover:text-rose-300"><Trash2 size={13} /> Delete</button>
                </div>
              </article>
            ))}
            {currentBankLoaded && !bankWaiting && !currentBankState?.error && !currentQuestions.length && !questionForm && <p className="rounded-xl border border-dashed border-slate-700 px-4 py-8 text-center text-sm text-slate-500">No questions in this paper yet.</p>}
          </section>
        </div>
      )}

      {!loading && section === "resources" && (
        <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <div className="min-w-0 space-y-3">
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
                <input type="file" accept=".pdf,application/pdf,image/jpeg,image/png,image/webp" disabled={uploadingResource} className="mt-2 block w-full min-w-0 max-w-full text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-cyan-400 file:px-3 file:py-2 file:font-bold file:text-slate-950"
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
              <p className="text-sm text-slate-300">{resourceForm?.is_published ? "Published in the student library" : "Draft. Save your changes, then use Publish on the resource card."}</p>
              <button disabled={busy || uploadingResource} className="inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-400 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"><Check size={15} />{saving||uploadingResource ? "Working…" : resourceForm?.id ? "Save changes" : "Add resource"}</button>
            </form>
          </div>

          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="min-w-0 text-sm font-semibold text-white">Study resources <span className="ml-1 text-xs font-normal text-slate-500">({data.resources.length})</span></h3>
              <button type="button" onClick={() => setResourceForm({ ...blankResource })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-500"><Plus size={14} /> New resource</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="col-span-2 min-w-0"><span className={labelClass}>Find a resource</span><input type="search" value={resourceSearch} onChange={event => { setResourceSearch(event.target.value); clearResourceSelection() }} placeholder="Title, course code, category, or department" className={inputClass} /></label>
              <label><span className={labelClass}>Publication</span><select value={resourceStatus} onChange={event => { setResourceStatus(event.target.value as PublishFilter); clearResourceSelection() }} className={selectClass}><option value="all">All statuses</option><option value="unpublished">Unpublished</option><option value="published">Published</option></select></label>
              <label><span className={labelClass}>Sort resources</span><select value={resourceSort} onChange={event => setResourceSort(event.target.value as typeof resourceSort)} className={selectClass}><option value="recent">Newest first</option><option value="course">Course code or title</option><option value="title">Title A–Z</option></select></label>
            </div>
            <SelectionToolbar name="resources" count={selectedResources.length} eligible={eligibleResources.length} busy={busy} publishing={bulkKind === "resource"}
              onSelect={() => setResourceSelection(new Set(eligibleResources.slice(0, selectionLimit).map(resource => resource.id)))}
              onClear={clearResourceSelection} onPublish={() => void publishSelected("resource", selectedResources)} />
            {visibleResources.map(resource => {
              const canSelect = canSelectResource(resource)
              const checked = canSelect && resourceSelection.has(resource.id)
              return (
              <article key={resource.id} className={`min-w-0 rounded-xl border p-4 ${checked ? "border-cyan-700 bg-cyan-950/20" : "border-slate-800 bg-slate-900/70"}`}>
                {!resource.is_published && <DraftCheckbox title={resource.title}
                  enabled={canSelect && !busy && (checked || selectedResources.length < selectionLimit)}
                  checked={checked} onChange={value => toggleDraft("resource", resource.id, value)}
                  caption={canSelect ? "Select draft" : "Not eligible: resource link required"} /> }
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 max-w-full flex-1 basis-48"><h4 className="break-words font-medium text-white">{resource.title}</h4><p className="mt-1 text-xs text-cyan-200">{resource.school}</p><p className="mt-1 text-xs text-slate-400">{resource.course_code ? `${resource.course_code} · ` : ""}{resource.category} · {resource.department} · {resource.level}</p><a href={resource.resource_url} target="_blank" rel="noopener noreferrer" className="mt-2 block max-w-full break-all text-xs text-cyan-300 underline underline-offset-2">{resource.resource_url}</a></div>
                  <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${resource.is_published ? "bg-emerald-950 text-emerald-300" : "bg-slate-800 text-slate-400"}`}>{resource.is_published ? "Published" : "Draft"}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1 border-t border-slate-800 pt-2.5">
                  <button type="button" disabled={busy} onClick={() => setResourceForm({ ...resource })} className={actionClass}><Pencil size={13} /> Edit</button>
                  <button type="button" disabled={busy} onClick={() => resource.is_published
                    ? void save("resource", { ...resource, is_published: false }, false)
                    : void publishSelected("resource", [resource])} className={actionClass}>{resource.is_published ? <EyeOff size={13} /> : <Eye size={13} />}{resource.is_published ? "Unpublish" : "Publish"}</button>
                  <button type="button" disabled={busy} onClick={() => void remove("resource", resource.id, resource.title)} className={actionClass + " ml-auto text-rose-400 hover:text-rose-300"}><Trash2 size={13} /> Delete</button>
                </div>
              </article>
              )
            })}
            {!visibleResources.length && <p className="rounded-xl border border-dashed border-slate-700 px-4 py-8 text-center text-sm text-slate-500">{data.resources.length ? "No resources match these filters." : "No resources added yet."}</p>}
          </div>
        </section>
      )}
    </div>
  )
}

