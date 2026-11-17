export type ImportQuestion = {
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
export type ImportError = { row: number; message: string }
const HEADERS = ["question_text", "option_a", "option_b", "option_c", "option_d", "correct_option"] as const

/** Minimal RFC4180 parser, including escaped quotes and embedded newlines. */
export function parseCsv(source: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], field = "", quoted = false
  const input = source.replace(/^\uFEFF/, "")
  for (let i = 0; i < input.length; i++) {
    const char = input[i]
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') { field += '"'; i++ }
      else if (char === '"') quoted = false
      else field += char
    } else if (char === '"' && field.length === 0) quoted = true
    else if (char === ',') { row.push(field); field = "" }
    else if (char === '\r' || char === '\n') {
      if (char === '\r' && input[i + 1] === '\n') i++
      row.push(field); field = ""
      if (row.some(cell => cell.trim())) rows.push(row)
      row = []
    } else field += char
  }
  if (quoted) throw new Error("CSV ends inside a quoted field")
  row.push(field)
  if (row.some(cell => cell.trim())) rows.push(row)
  return rows
}
export function validateCsv(source: string): { questions: ImportQuestion[]; errors: ImportError[] } {
  const rows = parseCsv(source)
  if (!rows.length) return { questions: [], errors: [{ row: 1, message: "CSV is empty" }] }
  const header = rows[0].map(v => v.trim().toLowerCase())
  const missing = HEADERS.filter(h => !header.includes(h))
  if (missing.length) return { questions: [], errors: [{ row: 1, message: `Missing columns: ${missing.join(", ")}` }] }
  const questions: ImportQuestion[] = [], errors: ImportError[] = []
  for (let i = 1; i < rows.length; i++) {
    const raw = rows[i]
    if (raw.length !== header.length) { errors.push({row:i+1,message:"Incorrect number of columns"}); continue }
    const get = (key: string) => (raw[header.indexOf(key)] ?? "").trim()
    const required = HEADERS.filter(h => !get(h))
    if (required.length) { errors.push({row:i+1,message:`Missing: ${required.join(", ")}`}); continue }
    if (HEADERS.some(h => get(h).length > (h === "question_text" ? 5000 : 1000))) {
      errors.push({row:i+1,message:"A required field is too long"}); continue
    }
    const correct = get("correct_option").toLowerCase()
    if (!["a","b","c","d"].includes(correct)) {errors.push({row:i+1,message:"correct_option must be a, b, c or d"});continue}
    const difficulty = (get("difficulty").toLowerCase() || "medium")
    if (!["easy","medium","hard"].includes(difficulty)) {errors.push({row:i+1,message:"Invalid difficulty"});continue}
    if (get("explanation").length>3000 || get("topic").length>120) { errors.push({row:i+1,message:"Explanation or topic too long"});continue }
    questions.push({
      question_text:get("question_text"),option_a:get("option_a"),option_b:get("option_b"),
      option_c:get("option_c"),option_d:get("option_d"),
      correct_option:correct as ImportQuestion["correct_option"],
      explanation:get("explanation")||null,topic:get("topic")||null,difficulty:difficulty as ImportQuestion["difficulty"],
    })
  }
  if (!questions.length && !errors.length) errors.push({row:2,message:"CSV has no question rows"})
  return {questions,errors}
}
