import { hasTrustedAdminRole } from "@/lib/admin-role"
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { examReading } from "@/lib/cbt/exam-reading"


const BULK_LIMIT = 50
const BULK_CONCURRENCY = 5
const QUESTION_LIMIT = 500
const GUIDE_BYTES = 256 * 1024
const PUBLIC_ORIGIN = "https://tobixfuoye.com.ng"
const PUBLIC_HOSTS = new Set(["tobixfuoye.com.ng", "www.tobixfuoye.com.ng"])
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const GUIDE_PATH = /^\/study-resources\/guides\/[a-z0-9][a-z0-9-]{0,219}$/
const MEDIA_PATH = /^\/api\/media\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i
const PRIVATE_FIXTURES = new Set([
  "d7676be6-faa5-4917-87aa-ea03321b760e",
  "bba1f08b-b787-456c-810b-901a777d9acf",
])

type BulkDatabase = ReturnType<typeof createServiceClient>
type BulkExam = {
  id: string
  title: string
  total_questions: number
  published: boolean
}
type BulkResource = {
  id: string
  title: string
  category: string
  file_type: string
  resource_url: string
  is_published: boolean
  updated_at: string | null
}
type BulkQuestion = {
  id: string
  question_text: string | null
  option_a: string | null
  option_b: string | null
  option_c: string | null
  option_d: string | null
  correct_option: string | null
}
type BulkItem<T> = { id: string; row: T } | { id: string; reason: string }

function isPrivateFixture(row: { id: string; title: string }) {
  const name = text(row.title, 500).normalize("NFKC").toLowerCase()
  return PRIVATE_FIXTURES.has(row.id.toLowerCase())
    || /^(?:test|demo|sample|placeholder|dummy|fixture)(?:[\s_-]+(?:\d+|[ivxlcdm]+))?\s*$/i.test(name)
    || /^(?:admin|system|smoke|qa|internal|temporary|staging)\s+(?:test|demo|fixture)(?:\b|[_:-])/i.test(name)
    || /^(?:test|demo|sample|placeholder|dummy|fixture)\s*[:–—-]\s*/i.test(name)
}

function parseBulkIds(raw: unknown) {
  if (!Array.isArray(raw) || !raw.length || raw.length > BULK_LIMIT
    || raw.some(id => typeof id !== "string" || !UUID.test(id))) {
    throw new ValidationError("Choose between 1 and 50 valid record IDs.")
  }
  return [...new Set(raw.map((id: string) => id.toLowerCase()))]
}

async function mapBounded<T, R>(items: T[], apply: (item: T) => Promise<R>): Promise<R[]> {
  const output: R[] = []
  for (let index = 0; index < items.length; index += BULK_CONCURRENCY) {
    output.push(...await Promise.all(items.slice(index, index + BULK_CONCURRENCY).map(apply)))
  }
  return output
}

type ResourceLocation =
  | { kind: "guide"; path: string }
  | { kind: "media"; id: string }
  | { kind: "external" }

function resourceLocation(raw: string | null | undefined): ResourceLocation | null {
  if (!raw || raw.length > 2000 || /[\s\\\u0000-\u001f\u007f]/.test(raw)) return null
  const relative = raw.startsWith("/") && !raw.startsWith("//")
  if (!relative && !raw.toLowerCase().startsWith("https://")) return null
  let url: URL
  try {
    url = new URL(raw, PUBLIC_ORIGIN)
  } catch {
    return null
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null
  if (PUBLIC_HOSTS.has(url.hostname)) {
    // Verify only known reader and local media routes, never arbitrary URLs supplied by a record.
    if (url.search || url.hash) return null
    const path = url.pathname.replace(/\/$/, "")
    if (GUIDE_PATH.test(path)) return { kind: "guide", path }
    const media = MEDIA_PATH.exec(path)
    return media ? { kind: "media", id: media[1].toLowerCase() } : null
  }
  // External storage links are syntax-validated only. Never request an external
  // host server-side: following a stored URL or redirect becomes an SSRF risk.
  const hostname = url.hostname.replace(/\.$/, "")
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(hostname)
    || /\.(?:localhost|local|internal|intranet|lan|home|test|invalid|example|onion|arpa)$/i.test(hostname)) return null
  return { kind: "external" }
}

function createGuideVerifier() {
  const saved = new Map<string, Promise<boolean>>()
  return function verifyGuide(path: string) {
    if (!GUIDE_PATH.test(path)) return Promise.resolve(false)
    const existing = saved.get(path)
    if (existing) return existing
    const result = (async () => {
      try {
        // Only the hard-coded public production origin is contacted. A successful
        // reader must render its study structure, not a 200 soft-404 or login page.
        const response = await fetch(new URL(path, PUBLIC_ORIGIN), {
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(2500),
          headers: { Accept: "text/html" },
        })
        if (response.status !== 200 || !response.body || !response.headers.get("content-type")?.includes("text/html")) {
          void response.body?.cancel().catch(() => {})
          return false
        }
        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        let bytes = 0
        let html = ""
        try {
          while (bytes < GUIDE_BYTES) {
            const { value, done } = await reader.read()
            if (done) break
            const allowed = value.subarray(0, GUIDE_BYTES - bytes)
            bytes += allowed.byteLength
            html += decoder.decode(allowed, { stream: true })
            if (/NEXT_HTTP_ERROR_FALLBACK;404|NEXT_NOT_FOUND/.test(html)) return false
            if (/<h1(?:\s[^>]*)?>[^<]+<\/h1>/i.test(html) && /Read on TobixFuoye/.test(html)
              && /<h3(?:\s[^>]*)?>Worked example<\/h3>/i.test(html)) return true
          }
          return false
        } finally {
          void reader.cancel().catch(() => {})
        }
      } catch {
        return false
      }
    })()
    saved.set(path, result)
    return result
  }
}

function summarizeBulk<T>(items: BulkItem<T>[], updated: Set<string>) {
  return {
    updated: items.filter(item => updated.has(item.id)).map(item => item.id),
    skipped: items.filter(item => !updated.has(item.id)).map(item => ({
      id: item.id,
      reason: "reason" in item ? item.reason : "Record changed or publication could not be verified.",
    })),
  }
}

async function bulkPublishExams(db: BulkDatabase, ids: string[], verifyGuide: ReturnType<typeof createGuideVerifier>) {
  const { data, error } = await db.from("practice_exams")
    .select("id,title,total_questions,published")
    .in("id", ids)
  if (error) throw error
  const byId = new Map((data as BulkExam[] | null ?? []).map(row => [row.id, row]))
  const items = await mapBounded(ids, async (id): Promise<BulkItem<BulkExam>> => {
    const row = byId.get(id)
    if (!row) return { id, reason: "Exam not found." }
    if (isPrivateFixture(row)) return { id, reason: "Private test or demonstration record." }
    if (row.published) return { id, reason: "Already published." }
    if (!text(row.title, 500)) return { id, reason: "Exam title is missing." }
    if (!Number.isInteger(row.total_questions) || row.total_questions < 2) {
      return { id, reason: "An exam needs at least two real questions; empty and one-question banks stay private." }
    }
    if (row.total_questions > QUESTION_LIMIT) return { id, reason: "This large bank requires individual review." }
    const mappedPaths = [...new Set(examReading[id] ?? [])].filter(path => GUIDE_PATH.test(path))
    if (!mappedPaths.length) return { id, reason: "No on-site study guide is mapped to this exam." }
    const supportedHosts = [...PUBLIC_HOSTS].map(hostname => "https://" + hostname)
    const mappedURLs = mappedPaths.flatMap(path => [path, ...supportedHosts.map(origin => origin + path)])
    const companion = await db.from("student_resources")
      .select("id,title,resource_url")
      .eq("is_published", true)
      .eq("file_type", "study_guide")
      .in("resource_url", mappedURLs)
    if (companion.error) {
      console.error("[admin/learning-library] could not verify mapped study resources", companion.error)
      return { id, reason: "The published companion study guide could not be verified." }
    }
    const guides = (companion.data as Pick<BulkResource, "id" | "title" | "resource_url">[] | null) ?? []
    const paths = [...new Set(guides.flatMap(resource => {
      if (isPrivateFixture(resource)) return []
      const location = resourceLocation(resource.resource_url)
      return location?.kind === "guide" ? [location.path] : []
    }))]
    if (!paths.length) return { id, reason: "Publish a mapped study guide before releasing this exam." }

    // Read answer metadata only on the server as an authenticated admin.
    // Neither options, question bodies, nor answer keys enter the response.
    const bank = await db.from("practice_questions")
      .select("id,question_text,option_a,option_b,option_c,option_d,correct_option", { count: "exact" })
      .eq("exam_id", id)
      .order("id", { ascending: true })
      .limit(QUESTION_LIMIT)
    if (bank.error) {
      console.error("[admin/learning-library] could not verify a question bank", bank.error)
      return { id, reason: "The question bank could not be verified." }
    }
    const questions = bank.data as BulkQuestion[] | null ?? []
    if (bank.count !== row.total_questions || questions.length !== row.total_questions) {
      return { id, reason: "Stored question count does not match the exam total." }
    }
    const invalid = questions.some(question => {
      const options = [question.option_a, question.option_b, question.option_c, question.option_d]
        .map(option => (option ?? "").trim().normalize("NFKC").replace(/\s+/g, " ").toLowerCase())
      return !question.question_text?.trim() || options.some(option => !option) || new Set(options).size !== 4
        || !/^[a-d]$/.test(question.correct_option ?? "")
    })
    if (invalid) return { id, reason: "One or more questions have missing, duplicate, or invalid answers." }

    let guideOk = false
    for (const path of paths) {
      if (await verifyGuide(path)) {
        guideOk = true
        break
      }
    }
    if (!guideOk) return { id, reason: "The mapped study guide does not resolve on the public site." }
    return { id, row }
  })
  const eligible = items.flatMap(item => "row" in item ? [item.row] : [])
  if (!eligible.length) return summarizeBulk(items, new Set())
  const eligibleIds = eligible.map(row => row.id)
  // Guard the declared count against a concurrent bank replacement. Freeze
  // remains independent: the only exam column changed by this action is published.
  const countGuard = eligible.map(row => "and(id.eq." + row.id + ",total_questions.eq." + row.total_questions + ")").join(",")
  const write = await db.from("practice_exams")
    .update({ published: true })
    .eq("published", false)
    .or(countGuard)
    .select("id")
  if (write.error) throw write.error
  const changed = new Set((write.data ?? []).map(row => row.id as string))
  const { data: confirmation, error: confirmationError } = await db.from("practice_exams")
    .select("id,published")
    .in("id", eligibleIds)
  if (confirmationError) throw confirmationError
  const confirmed = new Set((confirmation ?? []).filter(row => row.published === true && changed.has(row.id)).map(row => row.id as string))
  return summarizeBulk(items, confirmed)
}

async function bulkPublishResources(db: BulkDatabase, ids: string[], verifyGuide: ReturnType<typeof createGuideVerifier>) {
  const { data, error } = await db.from("student_resources")
    .select("id,title,category,file_type,resource_url,is_published,updated_at")
    .in("id", ids)
  if (error) throw error
  const byId = new Map((data as BulkResource[] | null ?? []).map(row => [row.id, row]))
  const items = await mapBounded(ids, async (id): Promise<BulkItem<BulkResource>> => {
    const row = byId.get(id)
    if (!row) return { id, reason: "Study resource not found." }
    if (isPrivateFixture(row)) return { id, reason: "Private test or demonstration record." }
    if (row.is_published) return { id, reason: "Already published." }
    if (!text(row.title, 500) || !text(row.category, 200)
      || !["pdf", "document", "past_question", "study_guide", "video", "link", "other"].includes(row.file_type)) {
      return { id, reason: "Resource title, category or type needs review." }
    }
    if (row.updated_at !== null && !/^[\dTtZz:.+ -]+$/.test(row.updated_at)) {
      return { id, reason: "Resource timestamp could not be checked." }
    }
    const location = resourceLocation(row.resource_url)
    if (!location) return { id, reason: "Use a valid public HTTPS resource or a supported TobixFuoye guide or media link." }
    if (location.kind === "guide" && !await verifyGuide(location.path)) {
      return { id, reason: "The study guide does not resolve on the public site." }
    }
    if (location.kind === "media") {
      const { data: asset, error: mediaError } = await db.from("media_assets")
        .select("id,visibility,status,r2_ready,b2_ready")
        .eq("id", location.id)
        .maybeSingle()
      if (mediaError) {
        console.error("[admin/learning-library] could not verify resource media", mediaError)
        return { id, reason: "The media record could not be verified." }
      }
      if (asset?.visibility !== "public" || asset.status !== "ready" || (!asset.r2_ready && !asset.b2_ready)) {
        return { id, reason: "The media must be publicly available and ready before publication." }
      }
    }
    return { id, row }
  })
  const eligible = items.flatMap(item => "row" in item ? [item.row] : [])
  if (!eligible.length) return summarizeBulk(items, new Set())
  const eligibleIds = eligible.map(row => row.id)
  // The timestamp is supplied by the database, checked above, and quoted for
  // PostgREST. A concurrent ordinary edit should not publish a different link.
  const editGuard = eligible.map(row => "and(id.eq." + row.id + ",updated_at."
    + (row.updated_at === null ? "is.null" : 'eq."' + row.updated_at + '"') + ")").join(",")
  const write = await db.from("student_resources")
    .update({ is_published: true, updated_at: new Date().toISOString() })
    .eq("is_published", false)
    .or(editGuard)
    .select("id")
  if (write.error) throw write.error
  const changed = new Set((write.data ?? []).map(row => row.id as string))
  const { data: confirmation, error: confirmationError } = await db.from("student_resources")
    .select("id,is_published")
    .in("id", eligibleIds)
  if (confirmationError) throw confirmationError
  const confirmed = new Set((confirmation ?? []).filter(row => row.is_published === true && changed.has(row.id)).map(row => row.id as string))
  return summarizeBulk(items, confirmed)
}

async function ensureManagedEditDoesNotPublish(db: BulkDatabase, kind: "exam" | "resource", id: string) {
  if (!UUID.test(id)) throw new ValidationError("Choose a valid record ID.")
  const link = await db.from("learning_publication_pairs").select("exam_id,resource_id")
    .eq(kind === "exam" ? "exam_id" : "resource_id", id).maybeSingle()
  if (link.error) throw link.error
  if (!link.data) return
  const current = kind === "exam"
    ? await db.from("practice_exams").select("published").eq("id", id).maybeSingle()
    : await db.from("student_resources").select("is_published").eq("id", id).maybeSingle()
  if (current.error) throw current.error
  const row = current.data
  if (!(row && ("published" in row ? row.published : row.is_published))) {
    throw new ValidationError("Save this draft first, then use Publish to release the linked exam and guide.")
  }
}

async function requireAdmin() {
  const session = await createClient()
  const { data: { user } } = await session.auth.getUser()
  return hasTrustedAdminRole(user) ? user : null
}

function text(value: unknown, max = 5000) {
  return typeof value === "string" ? value.trim().slice(0, max) : ""
}

class ValidationError extends Error {}

function positiveInteger(value: unknown, label: string, maximum = 10000) {
  const number = Number(value)
  if (!Number.isInteger(number) || number < 1 || number > maximum) {
    throw new ValidationError(`${label} must be a whole number between 1 and ${maximum}`)
  }
  return number
}

/** Supabase defaults to at most 1,000 rows per query. Admin must see ALL bank questions. */
async function loadAllQuestions(db: ReturnType<typeof createServiceClient>, examId?: string) {
  const questions: Array<Record<string, unknown>> = []
  const pageSize = 500
  for (let offset = 0; offset < 100000; offset += pageSize) {
    const source = db.from("practice_questions").select("*")
    const {data,error} = await (examId ? source.eq("exam_id", examId) : source)
      .order("created_at",{ascending:true}).order("id",{ascending:true})
      .range(offset,offset+pageSize-1)
    if (error) throw error
    questions.push(...(data ?? []))
    if ((data ?? []).length < pageSize) return questions
  }
  throw new Error("Question bank exceeds the admin pagination safety limit")
}

export async function GET(request: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const params = new URL(request.url).searchParams
  const scope = params.get("scope")
  const examId = params.get("exam_id")
  const questionId = params.get("question_id")
  if ([scope, examId, questionId].filter(value => value !== null).length > 1
    || ["scope", "exam_id", "question_id"].some(key => params.getAll(key).length > 1)
    || (scope !== null && scope !== "summary")
    || (examId !== null && !UUID.test(examId))
    || (questionId !== null && !UUID.test(questionId))) {
    return NextResponse.json({ error: "Choose one valid learning library scope or record ID." }, { status: 400 })
  }

  const db = createServiceClient()
  if (examId !== null) {
    try {
      return NextResponse.json({ questions: await loadAllQuestions(db, examId.toLowerCase()) })
    } catch (error) {
      console.error("[admin/learning-library] failed to load exam questions", error)
      return NextResponse.json({ error: "Unable to load this exam’s questions." }, { status: 500 })
    }
  }
  if (questionId !== null) {
    const { data, error } = await db.from("practice_questions").select("exam_id").eq("id", questionId.toLowerCase()).maybeSingle()
    if (error) {
      console.error("[admin/learning-library] failed to locate question bank", error)
      return NextResponse.json({ error: "Unable to locate this question’s exam." }, { status: 500 })
    }
    return NextResponse.json({ exam_id: data?.exam_id ?? null })
  }
  const [exams, questions, resources, catalog] = await Promise.all([
    db.from("practice_exams").select("*").order("created_at", { ascending: false }),
    scope === "summary"
      ? Promise.resolve({ data: [], error: null })
      : loadAllQuestions(db).then(data => ({ data, error: null })).catch(error => ({ data: null, error })),
    db.from("student_resources").select("*").order("created_at", { ascending: false }),
    db.from("academic_course_catalog").select("id,school,department,course_code,course_title,level,semester,credit_units,is_general,verification_status,source_url").order("course_code",{ascending:true}),
  ])
  const error = exams.error ?? questions.error ?? resources.error ?? catalog.error
  if (error) {
    console.error("[admin/learning-library] failed to load records", error)
    return NextResponse.json({ error: `Unable to load learning library records: ${error.message}` }, { status: 500 })
  }
  return NextResponse.json({
    exams: exams.data ?? [],
    questions: questions.data ?? [],
    resources: resources.data ?? [],
    course_catalog: catalog.data ?? [],
  })
}

export async function POST(request: Request) {
  const admin = await requireAdmin()
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  let body: Record<string, unknown>
  try {
    const contentLength = Number(request.headers.get("content-length") ?? 0)
    if (contentLength > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "The request payload is too large." }, { status: 413 })
    }
    const rawBody = await request.text()
    if (new TextEncoder().encode(rawBody).byteLength > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "The request payload is too large." }, { status: 413 })
    }
    const parsed: unknown = JSON.parse(rawBody)
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Expected a JSON object")
    body = parsed as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 })
  }

  const db = createServiceClient()
  const action = text(body.action, 30)

  try {
    if (action === "bulk_publish") {
      const ids = parseBulkIds(body.ids)
      const kind = body.kind
      if (kind !== "exam" && kind !== "resource") {
        throw new ValidationError("Choose either exams or study resources for bulk publication.")
      }
      // The stored reader and both publication flags are checked and changed in
      // one database transaction. Do not require an unpublished guide's public URL.
      const result = await db.rpc("publish_learning_pairs", { p_kind: kind, p_ids: ids })
      if (result.error) throw result.error
      const managed = (result.data ?? []) as {
        selected_id: string; exam_id: string; resource_id: string; published: boolean; reason: string | null
      }[]
      const matched = new Set(managed.map(item => item.selected_id))
      const legacyIds = ids.filter(id => !matched.has(id))
      const verifyGuide = createGuideVerifier()
      const legacy = legacyIds.length
        ? await (kind === "exam" ? bulkPublishExams(db, legacyIds, verifyGuide) : bulkPublishResources(db, legacyIds, verifyGuide))
          .catch(error => {
            console.error("[admin/learning-library] standalone publication failed", error)
            return { updated: [], skipped: legacyIds.map(id => ({ id, reason: "Standalone publication could not be confirmed. Refresh before retrying." })) }
          })
        : { updated: [], skipped: [] }
      const paired = managed.filter(item => item.published)
      return NextResponse.json({
        updated: [...paired.map(item => item.selected_id), ...legacy.updated],
        paired: paired.map(({ exam_id, resource_id }) => ({ exam_id, resource_id })),
        skipped: [...managed.filter(item => !item.published).map(item => ({
          id: item.selected_id, reason: item.reason ?? "The linked exam and guide could not be published.",
        })), ...legacy.skipped],
      })
    }

    if (action === "exam") {
      const id = text(body.id, 80)
      if (id && body.published === true) {
        await ensureManagedEditDoesNotPublish(db, "exam", id)
      }
      const title = text(body.title, 180)
      const school = text(body.school, 180)
      const department = text(body.department, 120)
      const level = text(body.level, 60)
      const subject = text(body.subject, 120)
      const course_code = text(body.course_code, 40).toUpperCase()
      const semester = body.semester === "second" ? "second" : "first"
      if (!title || !school || !department || !level || !subject) {
        return NextResponse.json({ error: "Exam title, school, department, level, and subject are required" }, { status: 400 })
      }
      // Protect officially verified course/semester mappings without guessing
      // unfamiliar codes. Other departments' courses remain editable pending verification.
      const matchCode=course_code.replace(/\\s+/g," ").replace(/([A-Z])(?=\\d)/g,"$1 ").trim()
      if(matchCode && /100/.test(level) && school.toUpperCase().includes("FUOYE")){
        const {data:verified, error:verifiedError}=await db.from("academic_course_catalog")
          .select("course_code,course_title,semester")
          .eq("level",100).eq("course_code",matchCode)
          .eq("department","Software Engineering").maybeSingle()
        if(verifiedError)throw verifiedError
        if(verified && verified.semester!==semester){
          return NextResponse.json({error:`${verified.course_code} (${verified.course_title}) belongs to the ${verified.semester} semester in FUOYE's Software Engineering course list. Choose the correct semester before saving.`},{status:400})
        }
      }
      const duration_minutes = positiveInteger(body.duration_minutes, "Duration", 1440)
      const payload = {
        title,
        description: text(body.description, 2000) || null,
        school,
        department,
        level,
        subject,
        course_code: course_code || null,
        semester,
        duration_minutes,
        published: body.published === true,
        ...(id ? {} : { created_by: admin.id }),
      }
      const query = id
        ? db.from("practice_exams").update(payload).eq("id", id)
        : db.from("practice_exams").insert(payload)
      const { data, error } = await query.select().single()
      if (error) throw error
      return NextResponse.json({ exam: data })
    }

    if (action === "import_questions") {
      const examId = text(body.exam_id, 80)
      const rows = body.questions
      if (!examId || !Array.isArray(rows) || rows.length < 1 || rows.length > 500) {
        return NextResponse.json({ error: "Choose an exam and provide between 1 and 500 question rows." }, { status: 400 })
      }

      const { data: exam, error: examError } = await db
        .from("practice_exams")
        .select("id, subject, course_code, published")
        .eq("id", examId)
        .maybeSingle()
      if (examError) throw examError
      if (!exam) return NextResponse.json({ error: "The selected exam was not found." }, { status: 404 })
      if (exam.published) {
        return NextResponse.json({ error: "Unpublish this exam before importing. Review the questions, then publish the exam again." }, { status: 409 })
      }

      const normalizedSubject = exam.subject.trim().toLocaleLowerCase()
      const normalizedCode = exam.course_code?.trim().replace(/\s+/g, "").toLocaleUpperCase() ?? ""
      const validOptions = ["a", "b", "c", "d"] as const
      let fileCourseCode = ""
      const questions = rows.map((row: unknown, index: number) => {
        if (!row || typeof row !== "object" || Array.isArray(row)) {
          throw new ValidationError(`Question row ${index + 1} is invalid.`)
        }
        const item = row as Record<string, unknown>
        const subject = text(item.subject, 120)
        const courseCode = text(item.course_code, 40).replace(/\s+/g, "").toLocaleUpperCase()
        const question_text = text(item.question_text, 5000)
        const option_a = text(item.option_a, 1000)
        const option_b = text(item.option_b, 1000)
        const option_c = text(item.option_c, 1000)
        const option_d = text(item.option_d, 1000)
        const correct_option = text(item.correct_option, 1).toLowerCase()
        if (!courseCode) throw new ValidationError(`Question row ${index + 1} needs a course_code.`)
        if (!fileCourseCode) fileCourseCode = courseCode
        if (
          subject.toLocaleLowerCase() !== normalizedSubject
          || (normalizedCode && courseCode !== normalizedCode)
          || (!normalizedCode && courseCode !== fileCourseCode)
        ) {
          throw new ValidationError(normalizedCode
            ? `Question row ${index + 1} has a subject or course code that does not match the selected exam.`
            : `Question row ${index + 1} must match the exam subject and use the same course code as the other rows.`)
        }
        if (!question_text || !option_a || !option_b || !option_c || !option_d || !validOptions.includes(correct_option as typeof validOptions[number])) {
          throw new ValidationError(`Question row ${index + 1} must include the question, four options, and a correct option (a–d).`)
        }
        const difficulty = text(item.difficulty, 20).toLowerCase() || "medium"
        if (!["easy", "medium", "hard"].includes(difficulty)) {
          throw new ValidationError(`Question row ${index + 1} has an invalid difficulty.`)
        }
        return {
          exam_id: examId,
          question_text,
          option_a,
          option_b,
          option_c,
          option_d,
          correct_option,
          explanation: text(item.explanation, 3000) || null,
          topic: text(item.topic, 120) || null,
          difficulty,
        }
      })

      if (!normalizedCode) {
        const { data: updatedExam, error: courseCodeError } = await db
          .from("practice_exams")
          .update({ course_code: fileCourseCode })
          .eq("id", examId)
          .is("course_code", null)
          .select("id")
          .maybeSingle()
        if (courseCodeError) throw courseCodeError
        if (!updatedExam) {
          return NextResponse.json({ error: "The exam course code changed during import. Refresh the page and try again." }, { status: 409 })
        }
      }

      const { data: inserted, error: insertError } = await db
        .from("practice_questions")
        .insert(questions)
        .select("id")
      if (insertError) throw insertError
      const { count, error: countError } = await db
        .from("practice_questions")
        .select("id", { count: "exact", head: true })
        .eq("exam_id", examId)
      if (countError) throw countError
      const { error: updateExamError } = await db
        .from("practice_exams")
        .update({ total_questions: count ?? 0 })
        .eq("id", examId)
      if (updateExamError) throw updateExamError
      return NextResponse.json({ imported: inserted?.length ?? 0, course_code: fileCourseCode })
    }

    if (action === "question") {
      const id = text(body.id, 80)
      const exam_id = text(body.exam_id, 80)
      const question_text = text(body.question_text, 5000)
      const options = ["a", "b", "c", "d"] as const
      const option_a = text(body.option_a, 1000)
      const option_b = text(body.option_b, 1000)
      const option_c = text(body.option_c, 1000)
      const option_d = text(body.option_d, 1000)
      const correct_option = text(body.correct_option, 1).toLowerCase()
      if (!exam_id || !question_text || !option_a || !option_b || !option_c || !option_d || !options.includes(correct_option as typeof options[number])) {
        return NextResponse.json({ error: "Question, exam, all four options, and a correct option are required" }, { status: 400 })
      }
      const payload = {
        exam_id,
        question_text,
        option_a,
        option_b,
        option_c,
        option_d,
        correct_option,
        explanation: text(body.explanation, 3000) || null,
        topic: text(body.topic, 120) || null,
        difficulty: ["easy", "medium", "hard"].includes(text(body.difficulty)) ? text(body.difficulty) : "medium",
      }
      let previousExamId: string | null = null
      if (id) {
        const { data: previousQuestion, error: previousQuestionError } = await db
          .from("practice_questions")
          .select("exam_id")
          .eq("id", id)
          .maybeSingle()
        if (previousQuestionError) throw previousQuestionError
        previousExamId = previousQuestion?.exam_id ?? null
      }
      const query = id
        ? db.from("practice_questions").update(payload).eq("id", id)
        : db.from("practice_questions").insert(payload)
      const { data, error } = await query.select().single()
      if (error) throw error
      for (const affectedExamId of new Set([exam_id, previousExamId].filter((value): value is string => value !== null))) {
        const { count, error: countError } = await db.from("practice_questions").select("id", { count: "exact", head: true }).eq("exam_id", affectedExamId)
        if (countError) throw countError
        const { error: updateExamError } = await db.from("practice_exams").update({ total_questions: count ?? 0 }).eq("id", affectedExamId)
        if (updateExamError) throw updateExamError
      }
      return NextResponse.json({ question: data })
    }

    if (action === "resource") {
      const id = text(body.id, 80)
      if (id && body.is_published === true) {
        await ensureManagedEditDoesNotPublish(db, "resource", id)
      }
      const title = text(body.title, 180)
      const school = text(body.school, 180)
      const category = text(body.category, 80)
      const department = text(body.department, 120)
      const level = text(body.level, 60)
      const resource_url = text(body.resource_url, 2000)
      const file_type = text(body.file_type, 40)
      if (!title || !school || !category || !department || !level || !(/^https?:\/\/\S+$/i.test(resource_url) || /^\/api\/media\/[0-9a-f-]{36}$/i.test(resource_url))) {
        return NextResponse.json({ error: "Title, school, category, department, level, and a valid HTTP(S) resource URL are required" }, { status: 400 })
      }
      if (!["pdf", "document", "past_question", "study_guide", "video", "link", "other"].includes(file_type)) {
        return NextResponse.json({ error: "Invalid resource type" }, { status: 400 })
      }
      const payload = {
        title,
        description: text(body.description, 2000) || null,
        school,
        category,
        department,
        level,
        course_code: text(body.course_code, 40) || null,
        file_type,
        resource_url,
        is_published: body.is_published === true,
        updated_at: new Date().toISOString(),
        ...(id ? {} : { created_by: admin.id }),
      }
      const query = id
        ? db.from("student_resources").update(payload).eq("id", id)
        : db.from("student_resources").insert(payload)
      const { data, error } = await query.select().single()
      if (error) throw error
      return NextResponse.json({ resource: data })
    }

    return NextResponse.json({ error: "Unknown learning library action" }, { status: 400 })
  } catch (error) {
    if (error instanceof ValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    console.error("[admin/learning-library] save failed", error)
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to save record" }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { searchParams } = new URL(request.url)
  const entity = searchParams.get("entity")
  const id = searchParams.get("id")
  if (!id || !["exam", "question", "resource"].includes(entity ?? "")) {
    return NextResponse.json({ error: "A valid entity and record id are required" }, { status: 400 })
  }

  const db = createServiceClient()
  if (entity === "exam") {
    const { count, error: countError } = await db.from("exam_attempts").select("id", { count: "exact", head: true }).eq("exam_id", id)
    if (countError) return NextResponse.json({ error: countError.message }, { status: 500 })
    if ((count ?? 0) > 0) return NextResponse.json({ error: "This exam has student attempts and cannot be deleted. Unpublish it instead." }, { status: 409 })
    const { error } = await db.from("practice_exams").delete().eq("id", id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  } else if (entity === "question") {
    const { count, error: countError } = await db.from("exam_answers").select("id", { count: "exact", head: true }).eq("question_id", id)
    if (countError) return NextResponse.json({ error: countError.message }, { status: 500 })
    if ((count ?? 0) > 0) return NextResponse.json({ error: "This question has student answers and cannot be deleted." }, { status: 409 })
    const { data: question, error: readError } = await db.from("practice_questions").select("exam_id").eq("id", id).maybeSingle()
    if (readError) return NextResponse.json({ error: readError.message }, { status: 500 })
    const { error } = await db.from("practice_questions").delete().eq("id", id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    if (question) {
      const { count, error: remainingCountError } = await db.from("practice_questions").select("id", { count: "exact", head: true }).eq("exam_id", question.exam_id)
      if (remainingCountError) return NextResponse.json({ error: remainingCountError.message }, { status: 500 })
      const { error: updateError } = await db.from("practice_exams").update({ total_questions: count ?? 0 }).eq("id", question.exam_id)
      if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 })
    }
  } else {
    const { error } = await db.from("student_resources").delete().eq("id", id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}


