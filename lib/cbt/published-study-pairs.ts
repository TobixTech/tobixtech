import "server-only"
import { cache } from "react"
import { createServiceClient } from "@/lib/supabase/service"

const SLUG = /^[a-z0-9][a-z0-9-]{0,219}$/
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
type JsonObject = Record<string, unknown>
type StudySection = {
  topic: string
  lesson: string
  example: string
  detail?: string[]
  check?: { prompt: string; answer: string }
}
type StudyReader = { code: string; title: string; url: string; sections: StudySection[] }

function object(value: unknown): JsonObject | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as JsonObject : null
}

function related(value: unknown) {
  return object(Array.isArray(value) && value.length === 1 ? value[0] : value)
}

function reader(value: unknown, slug: string): StudyReader | null {
  const row = object(value)
  if (!row || row.slug !== slug || typeof row.code !== "string" || !row.code.trim()
    || typeof row.title !== "string" || !row.title.trim() || !Array.isArray(row.sections)
    || !row.sections.length || row.sections.length > 100) return null
  const sections: StudySection[] = []
  for (const value of row.sections) {
    const section = object(value)
    if (!section || typeof section.topic !== "string" || !section.topic.trim()
      || typeof section.lesson !== "string" || !section.lesson.trim()
      || typeof section.example !== "string" || !section.example.trim()) return null
    const detail = section.detail
    const check = object(section.check)
    sections.push({
      topic: section.topic, lesson: section.lesson, example: section.example,
      ...(Array.isArray(detail) && detail.every((item: unknown): item is string => typeof item === "string") ? { detail } : {}),
      ...(check && typeof check.prompt === "string" && typeof check.answer === "string"
        ? { check: { prompt: check.prompt, answer: check.answer } } : {}),
    })
  }
  // Whitelist reader fields; never serialize the table row or arbitrary JSON fields.
  return { code: row.code, title: row.title, url: guidePath(slug), sections }
}

function guidePath(slug: string) {
  return `/study-resources/guides/${slug}`
}

function resourceIsPublic(value: unknown, slug: string) {
  const row = related(value)
  const path = guidePath(slug)
  return row?.is_published === true && row.file_type === "study_guide"
    && [path, `https://tobixfuoye.com.ng${path}`, `https://www.tobixfuoye.com.ng${path}`].includes(String(row.resource_url ?? ""))
}

type ManagedGuide = { registered: false } | { registered: true; guide: StudyReader | null; examId: string | null }

export const loadManagedStudyGuide = cache(async (slug: string): Promise<ManagedGuide> => {
  if (!SLUG.test(slug)) return { registered: false }
  const db = createServiceClient()
  const { data, error } = await db.from("learning_publication_pairs")
    .select("exam_id,slug,reader,exam:practice_exams!inner(published),resource:student_resources!inner(is_published,file_type,resource_url)")
    .eq("slug", slug)
    .maybeSingle()
  if (error) throw new Error("Unable to verify study guide availability")
  if (!data) return { registered: false }
  const guide = resourceIsPublic(data.resource, slug) ? reader(data.reader, slug) : null
  return {
    registered: true,
    guide,
    examId: guide && related(data.exam)?.published === true && typeof data.exam_id === "string" && UUID.test(data.exam_id)
      ? data.exam_id : null,
  }
})

export const loadManagedExamGuide = cache(async (id: string): Promise<{ registered: boolean; path: string | null }> => {
  if (!UUID.test(id)) return { registered: false, path: null }
  const db = createServiceClient()
  const { data, error } = await db.from("learning_publication_pairs")
    .select("slug,exam:practice_exams!inner(published),resource:student_resources!inner(is_published,file_type,resource_url)")
    .eq("exam_id", id)
    .maybeSingle()
  if (error) throw new Error("Unable to verify companion guide availability")
  if (!data) return { registered: false, path: null }
  const slug = data.slug
  if (typeof slug !== "string" || !SLUG.test(slug) || related(data.exam)?.published !== true || !resourceIsPublic(data.resource, slug)) {
    return { registered: true, path: null }
  }
  return { registered: true, path: guidePath(slug) }
})
