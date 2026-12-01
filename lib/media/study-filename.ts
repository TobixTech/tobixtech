const extensions: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
}

function slug(value: string) {
  return value.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
}

export function studyFilename(name: string, mime: string) {
  const original = name.split(/[\\/]/).pop()?.replace(/\.[^.]+$/, "") ?? ""
  const stem = slug(original).slice(0, 125).replace(/-+$/, "") || "study-resource"
  return `${stem}.${extensions[mime] ?? "bin"}`
}

export function namedStudyUpload(file: File, resource: { title: string; school: string; course_code?: string | null; file_type: string }) {
  const code = slug((resource.course_code ?? "").replace(/([a-z])(\d)/i, "$1 $2"))
  const school = slug(resource.school)
  const fuoye = /(?:^|-)fuoye(?:-|$)|^federal-university-oye-ekiti$/.test(school)
  const title = slug(resource.title)
  const name = fuoye && code && resource.file_type === "past_question"
    ? `fuoye-${code}-cbt-past-questions-tobixfuoye`
    : [fuoye && !title.startsWith("fuoye-") ? "fuoye" : "", code && !title.includes(code) ? code : "", title].filter(Boolean).join("-")
  return new File([file], studyFilename(`${name}.file`, file.type), { type: file.type, lastModified: file.lastModified })
}
