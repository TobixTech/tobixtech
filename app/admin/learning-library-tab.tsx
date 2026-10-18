"use client"

import { useCallback, useEffect, useState } from "react"
import {
  BookOpen,
  Check,
  Eye,
  EyeOff,
  FileQuestion,
  FileText,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react"

type Exam = {
  id: string
  title: string
  description: string | null
  department: string
  level: string
  subject: string
  duration_minutes: number
  total_questions: number
  published: boolean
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
  category: string
  department: string
  level: string
  course_code: string | null
  file_type: string
  resource_url: string
  is_published: boolean
}

type LibraryData = { exams: Exam[]; questions: Question[]; resources: Resource[] }
type ExamForm = Omit<Exam, "id" | "total_questions"> & { id?: string }
type QuestionForm = Omit<Question, "id"> & { id?: string }
type ResourceForm = Omit<Resource, "id"> & { id?: string }

const blankExam: ExamForm = {
  title: "",
  description: "",
  department: "",
  level: "",
  subject: "",
  duration_minutes: 30,
  published: false,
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

export function LearningLibraryTab() {
  const [section, setSection] = useState<"exams" | "resources">("exams")
  const [data, setData] = useState<LibraryData>({ exams: [], questions: [], resources: [] })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [examForm, setExamForm] = useState<ExamForm | null>(null)
  const [selectedExam, setSelectedExam] = useState("")
  const [questionForm, setQuestionForm] = useState<QuestionForm | null>(null)
  const [resourceForm, setResourceForm] = useState<ResourceForm | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const result = await requestLibrary("/api/admin/learning-library") as LibraryData
      setData(result)
      setSelectedExam(current => result.exams.some(exam => exam.id === current) ? current : result.exams[0]?.id ?? "")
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

  const currentQuestions = data.questions.filter(question => question.exam_id === selectedExam)
  const currentExam = data.exams.find(exam => exam.id === selectedExam)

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

      <div className="flex gap-2 border-b border-slate-800">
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

      {!loading && section === "exams" && (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Exam papers</h3>
              <button type="button" onClick={() => setExamForm({ ...blankExam })} className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-300"><Plus size={14} /> New exam</button>
            </div>
            {examForm && (
              <form onSubmit={event => { event.preventDefault(); void save("exam", examForm) }} className="space-y-3 rounded-xl border border-cyan-900/70 bg-slate-900 p-4">
                <div className="flex items-center justify-between"><h4 className="text-sm font-semibold text-white">{examForm.id ? "Edit exam" : "Create exam"}</h4><button type="button" aria-label="Close exam form" onClick={() => setExamForm(null)} className="text-slate-400 hover:text-white"><X size={17} /></button></div>
                <label className="block"><span className={labelClass}>Title</span><input required maxLength={180} value={examForm.title} onChange={event => setExamForm({ ...examForm, title: event.target.value })} className={inputClass} /></label>
                <div className="grid grid-cols-2 gap-3">
                  <label><span className={labelClass}>Department</span><input required value={examForm.department} onChange={event => setExamForm({ ...examForm, department: event.target.value })} className={inputClass} /></label>
                  <label><span className={labelClass}>Level</span><input required value={examForm.level} onChange={event => setExamForm({ ...examForm, level: event.target.value })} className={inputClass} /></label>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label><span className={labelClass}>Subject</span><input required value={examForm.subject} onChange={event => setExamForm({ ...examForm, subject: event.target.value })} className={inputClass} /></label>
                  <label><span className={labelClass}>Duration (minutes)</span><input required type="number" min={1} max={1440} value={examForm.duration_minutes} onChange={event => setExamForm({ ...examForm, duration_minutes: Number(event.target.value) })} className={inputClass} /></label>
                </div>
                <label className="block"><span className={labelClass}>Description</span><textarea rows={2} value={examForm.description ?? ""} onChange={event => setExamForm({ ...examForm, description: event.target.value })} className={inputClass} /></label>
                <label className="flex items-center gap-2 text-sm text-slate-300"><input type="checkbox" checked={examForm.published} onChange={event => setExamForm({ ...examForm, published: event.target.checked })} className="accent-cyan-400" />Published on exam practice page</label>
                <button disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-400 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"><Check size={15} />{saving ? "Saving…" : "Save exam"}</button>
              </form>
            )}
            {data.exams.map(exam => (
              <article key={exam.id} className={`rounded-xl border p-3.5 transition ${selectedExam === exam.id ? "border-cyan-700 bg-cyan-950/20" : "border-slate-800 bg-slate-900/70"}`}>
                <button type="button" onClick={() => setSelectedExam(exam.id)} className="w-full text-left">
                  <div className="flex items-start justify-between gap-3"><h4 className="font-medium text-white">{exam.title}</h4><span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${exam.published ? "bg-emerald-950 text-emerald-300" : "bg-slate-800 text-slate-400"}`}>{exam.published ? "Published" : "Draft"}</span></div>
                  <p className="mt-1 text-xs text-slate-400">{exam.department} · {exam.level} · {exam.subject}</p>
                  <p className="mt-2 text-[11px] text-slate-500">{exam.total_questions} questions · {exam.duration_minutes} min</p>
                </button>
                <div className="mt-3 flex gap-2 border-t border-slate-800 pt-2.5">
                  <button type="button" onClick={() => { setSelectedExam(exam.id); setExamForm({ ...exam }) }} className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-300"><Pencil size={13} /> Edit</button>
                  <button type="button" onClick={() => void save("exam", { ...exam, published: !exam.published })} className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-300">{exam.published ? <EyeOff size={13} /> : <Eye size={13} />}{exam.published ? "Unpublish" : "Publish"}</button>
                  <button type="button" onClick={() => void remove("exam", exam.id, exam.title)} className="ml-auto inline-flex items-center gap-1.5 text-xs text-rose-400 hover:text-rose-300"><Trash2 size={13} /> Delete</button>
                </div>
              </article>
            ))}
            {!data.exams.length && <p className="rounded-xl border border-dashed border-slate-700 px-4 py-8 text-center text-sm text-slate-500">No exam papers yet. Create one to start adding questions.</p>}
          </section>

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><h3 className="text-sm font-semibold text-white">Questions</h3><p className="mt-1 text-xs text-slate-500">{currentExam ? `For ${currentExam.title}` : "Select an exam paper first"}</p></div>
              <button type="button" disabled={!currentExam} onClick={() => setQuestionForm(blankQuestion(selectedExam))} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-500 disabled:opacity-40"><Plus size={14} /> Add question</button>
            </div>
            {questionForm && (
              <form onSubmit={event => { event.preventDefault(); void save("question", questionForm) }} className="space-y-3 rounded-xl border border-cyan-900/70 bg-slate-900 p-4">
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
            {currentQuestions.map((question, index) => (
              <article key={question.id} className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="flex items-start gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold text-cyan-300">{index + 1}</span><div className="min-w-0 flex-1"><p className="whitespace-pre-wrap text-sm font-medium text-white">{question.question_text}</p><p className="mt-2 text-xs text-slate-400">Correct: <span className="font-semibold uppercase text-emerald-300">{question.correct_option}</span> · {question.difficulty}{question.topic ? ` · ${question.topic}` : ""}</p></div></div>
                <div className="mt-3 flex justify-end gap-4 border-t border-slate-800 pt-2.5">
                  <button type="button" onClick={() => setQuestionForm({ ...question })} className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-300"><Pencil size={13} /> Edit</button>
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
              <label className="block"><span className={labelClass}>Description</span><textarea rows={2} value={resourceForm?.description ?? ""} onChange={event => setResourceForm({ ...(resourceForm ?? blankResource), description: event.target.value })} className={inputClass} /></label>
              <label className="block"><span className={labelClass}>Resource URL</span><input required type="url" placeholder="https://" value={resourceForm?.resource_url ?? ""} onChange={event => setResourceForm({ ...(resourceForm ?? blankResource), resource_url: event.target.value })} className={inputClass} /></label>
              <div className="grid grid-cols-2 gap-3">
                <label><span className={labelClass}>Category</span><input required value={resourceForm?.category ?? ""} onChange={event => setResourceForm({ ...(resourceForm ?? blankResource), category: event.target.value })} className={inputClass} /></label>
                <label><span className={labelClass}>File type</span><select value={resourceForm?.file_type ?? "pdf"} onChange={event => setResourceForm({ ...(resourceForm ?? blankResource), file_type: event.target.value })} className={selectClass}><option value="pdf">PDF</option><option value="document">Document</option><option value="past_question">Past question</option><option value="study_guide">Study guide</option><option value="video">Video</option><option value="link">Link</option><option value="other">Other</option></select></label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label><span className={labelClass}>Department</span><input required value={resourceForm?.department ?? ""} onChange={event => setResourceForm({ ...(resourceForm ?? blankResource), department: event.target.value })} className={inputClass} /></label>
                <label><span className={labelClass}>Level</span><input required value={resourceForm?.level ?? ""} onChange={event => setResourceForm({ ...(resourceForm ?? blankResource), level: event.target.value })} className={inputClass} /></label>
              </div>
              <label className="block"><span className={labelClass}>Course code (optional)</span><input value={resourceForm?.course_code ?? ""} onChange={event => setResourceForm({ ...(resourceForm ?? blankResource), course_code: event.target.value })} className={inputClass} /></label>
              <label className="flex items-center gap-2 text-sm text-slate-300"><input type="checkbox" checked={resourceForm?.is_published ?? false} onChange={event => setResourceForm({ ...(resourceForm ?? blankResource), is_published: event.target.checked })} className="accent-cyan-400" />Published in student library</label>
              <button disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-400 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"><Check size={15} />{saving ? "Saving…" : resourceForm?.id ? "Save changes" : "Add resource"}</button>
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
                  <div className="min-w-0"><h4 className="font-medium text-white">{resource.title}</h4><p className="mt-1 text-xs text-slate-400">{resource.course_code ? `${resource.course_code} · ` : ""}{resource.category} · {resource.department} · {resource.level}</p><a href={resource.resource_url} target="_blank" rel="noopener noreferrer" className="mt-2 block truncate text-xs text-cyan-300 underline underline-offset-2">{resource.resource_url}</a></div>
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
