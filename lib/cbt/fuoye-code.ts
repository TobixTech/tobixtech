export function isFuoyeSchool(school: string): boolean {
  const name = school.toLowerCase().replace(/[^a-z]/g, "")
  return ["fuoye", "federaluniversityoyeekiti", "federaluniversityoyeekitifuoye"].includes(name)
}

export function fuoyeCourseSlug(code: string): string | undefined {
  const parts = /^([a-z]{2,6})[\s-]*(\d{3}[a-z]?)$/i.exec(code.trim())
  return parts ? `${parts[1]}-${parts[2]}`.toLowerCase() : undefined
}
