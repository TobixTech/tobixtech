import { hasTrustedAdminRole } from "@/lib/admin-role"
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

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
async function loadAllQuestions(db: ReturnType<typeof createServiceClient>) {
  const questions: Array<Record<string, unknown>> = []
  const pageSize = 500
  for (let offset = 0; offset < 100000; offset += pageSize) {
    const {data,error} = await db.from("practice_questions").select("*")
      .order("created_at",{ascending:true}).order("id",{ascending:true})
      .range(offset,offset+pageSize-1)
    if (error) throw error
    questions.push(...(data ?? []))
    if ((data ?? []).length < pageSize) return questions
  }
  throw new Error("Question bank exceeds the admin pagination safety limit")
}

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const db = createServiceClient()
  const [exams, questions, resources, catalog] = await Promise.all([
    db.from("practice_exams").select("*").order("created_at", { ascending: false }),
    loadAllQuestions(db).then(data => ({ data, error: null })).catch(error => ({ data: null, error })),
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
    body = JSON.parse(rawBody) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 })
  }

  const db = createServiceClient()
  const action = text(body.action, 30)

  try {
    if (action === "exam") {
      const id = text(body.id, 80)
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
