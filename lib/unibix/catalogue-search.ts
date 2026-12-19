// Expressions in the PostgREST OR grammar are built only from these tokens.
export function catalogueTerms(search: string) {
  const tokens = search.trim().replace(/[^\p{L}\p{N} -]/gu, " ").trim().split(/[\s-]+/).filter(Boolean)
  const compact = tokens.join("")
  const softwareEngineeringAlias = /^(?:se|sen|swe)$/i.test(compact)
  const code = /^([a-z]{2,12})(\d{2,4})$/i.exec(compact)
  return { tokens, phrase: tokens.join("%"), softwareEngineeringAlias, code }
}

export function catalogueSearch(search: string) {
  const { tokens, phrase, softwareEngineeringAlias, code } = catalogueTerms(search)
  if (!tokens.length) return null
  if (softwareEngineeringAlias) {
    return "department.ilike.%Software%Engineering%,course_code.ilike.SEN%,course_code.ilike.SWE%"
  }
  return [
    "title.ilike.%" + phrase + "%",
    "department.ilike.%" + phrase + "%",
    "course_code.ilike.%" + (code ? code[1] + "%" + code[2] : phrase) + "%",
  ].join(",")
}
