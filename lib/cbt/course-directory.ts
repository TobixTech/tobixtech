import "server-only"
import { cache } from "react"
import { loadCbtCatalog, type CatalogCourse, type CatalogSet } from "@/lib/cbt/catalog"

export const practiceBaseUrl = "https://tobixfuoye.com.ng"

export type CoursePathway = CatalogCourse & { slug?: string }
type FuoyeCourse = CatalogCourse & { slug: string }

export function isFuoyeSchool(school: string): boolean {
  const name = school.toLowerCase().replace(/[^a-z]/g, "")
  return ["fuoye", "federaluniversityoyeekiti", "federaluniversityoyeekitifuoye"].includes(name)
}

export function fuoyeCourseSlug(code: string): string | undefined {
  const parts = /^([a-z]{2,6})[\s-]*(\d{3}[a-z]?)$/i.exec(code.trim())
  return parts ? `${parts[1]}-${parts[2]}`.toLowerCase() : undefined
}

export function isPastQuestionSet(set: CatalogSet): boolean {
  if (!set.legacy) return set.exam_type === "past_question"
  return /\bFUOYE\b/i.test(set.title) && /\bpast questions?\b/i.test(set.title)
    && !/\badapt(?:ation|ed)|\bunverified\b/i.test(set.title)
}

export function groupFuoyeCourses(courses: CatalogCourse[]): FuoyeCourse[] {
  const byCode = new Map<string, FuoyeCourse>()
  for (const course of courses) {
    if (!isFuoyeSchool(course.school)) continue
    const slug = fuoyeCourseSlug(course.code)
    const sets = course.sets.filter(set => set.question_count > 0)
    if (!slug || !sets.length) continue

    const existing = byCode.get(slug)
    const code = slug.replace("-", " ").toUpperCase()
    const title = fuoyeCourseSlug(course.title) === slug ? code : course.title
    if (existing) {
      const ids = new Set(existing.sets.map(set => set.id))
      existing.sets.push(...sets.filter(set => !ids.has(set.id)))
      if (existing.title === code) existing.title = title
      if (existing.department !== course.department) existing.department = "Multiple departments"
    } else {
      byCode.set(slug, { ...course, code, title, slug, sets })
    }
  }
  return [...byCode.values()].sort((a, b) => a.slug.localeCompare(b.slug))
}

export const loadCourseDirectory = cache(async () => {
  const catalog = await loadCbtCatalog()
  const fuoyeCourses = groupFuoyeCourses(catalog.courses)
  const fuoyeSetIds = new Set(fuoyeCourses.flatMap(course => course.sets.map(set => set.id)))
  const otherCourses = catalog.courses.filter(course => !course.sets.some(set => fuoyeSetIds.has(set.id)))
  return { fuoyeCourses, otherCourses, mode: catalog.mode }
})

export function courseSnippet(course: FuoyeCourse) {
  const available = course.sets.filter(set => !set.is_frozen)
  const past = course.sets.some(isPastQuestionSet)
  const availablePast = available.some(isPastQuestionSet)
  const featuredSets = availablePast ? available.filter(isPastQuestionSet) : available
  const timed = featuredSets.some(set => set.duration_minutes > 0)
  const subject = course.title === course.code ? course.code : `${course.code} (${course.title})`
  const resource = availablePast ? "CBT past questions" : "CBT practice questions"
  const question = `Where can I find FUOYE ${course.code} ${past ? "past questions" : "practice questions"}?`
  const answer = available.length
    ? `You can practice FUOYE ${subject} ${resource}${timed ? " in timed sets" : ""} and review your answers after submission on Tobix Technology.${past && !availablePast ? " New attempts for the past-question sets are temporarily paused." : ""}`
    : `Tobix Technology lists FUOYE ${subject} ${past ? "past-question and practice sets" : "practice sets"}. New attempts are temporarily paused for these sets.`

  const courseLabel = course.title === course.code ? course.code : `${course.code}: ${course.title}`
  const title = `${courseLabel} ${past ? "CBT Past Questions" : "CBT Practice"} | Tobix Technology`
  const description = available.length
    ? `Practice ${timed ? "timed " : ""}FUOYE ${course.code} CBT ${availablePast ? "past questions" : "questions"} and review your answers on Tobix Technology.${past && !availablePast ? " Past-question sets are temporarily paused." : ""}`
    : `Browse FUOYE ${course.code} CBT ${past ? "past questions and practice sets" : "practice sets"} on Tobix Technology. New attempts are temporarily paused.`

  return { question, answer, title, description }
}
