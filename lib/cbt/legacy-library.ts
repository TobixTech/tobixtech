/**
 * Browser-only saved Study library for the classic, device-profile CBT.
 * It is NOT cloud-synced. Avoid claiming otherwise in the UI.
 */
export type SavedExam = {
  id: string
  title: string
  subject: string
  department: string
  level: string
  questionCount: number
  durationMinutes: number
  savedAt: string
}
export type SavedReviewQuestion = {
  id: string
  examId: string
  examTitle: string
  questionText: string
  topic: string | null
  options: { a: string; b: string; c: string; d: string }
  selectedOption: string | null
  correctOption: string
  explanation: string | null
  savedAt: string
}

const EXAMS_KEY = "tobix:study:saved-exams:v1"
const QUESTIONS_KEY = "tobix:study:saved-questions:v1"

function readList<T>(key: string, valid: (value: unknown) => value is T): T[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(key)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(valid) : []
  } catch { return [] }
}
function isSavedExam(item: unknown): item is SavedExam {
  if (!item || typeof item !== "object") return false
  const v = item as Partial<SavedExam>
  return typeof v.id === "string" && typeof v.title === "string" &&
    typeof v.subject === "string" && typeof v.savedAt === "string"
}
function isSavedQuestion(item: unknown): item is SavedReviewQuestion {
  if (!item || typeof item !== "object") return false
  const v = item as Partial<SavedReviewQuestion>
  return typeof v.id === "string" && typeof v.examId === "string" &&
    typeof v.questionText === "string" && typeof v.correctOption === "string" &&
    !!v.options && typeof v.options.a === "string"
}
export function getSavedExams() { return readList(EXAMS_KEY,isSavedExam) }
export function getSavedReviewQuestions() { return readList(QUESTIONS_KEY,isSavedQuestion) }
export function toggleSavedExam(item: Omit<SavedExam,"savedAt">): boolean {
  const saved=getSavedExams()
  const exists=saved.some(exam=>exam.id===item.id)
  const next=exists ? saved.filter(exam=>exam.id!==item.id) :
    [{...item,savedAt:new Date().toISOString()},...saved].slice(0,150)
  window.localStorage.setItem(EXAMS_KEY,JSON.stringify(next))
  window.dispatchEvent(new Event("tobix-study-saved"))
  return !exists
}
export function toggleSavedReviewQuestion(item: Omit<SavedReviewQuestion,"savedAt">): boolean {
  const saved=getSavedReviewQuestions()
  const exists=saved.some(q=>q.id===item.id && q.examId===item.examId)
  const next=exists ? saved.filter(q=>q.id!==item.id || q.examId!==item.examId) :
    [{...item,savedAt:new Date().toISOString()},...saved].slice(0,300)
  window.localStorage.setItem(QUESTIONS_KEY,JSON.stringify(next))
  window.dispatchEvent(new Event("tobix-study-saved"))
  return !exists
}
