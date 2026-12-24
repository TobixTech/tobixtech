export type ChatLink = { url: string; host: string; resourcePath?: string; label: string }
export type RichRun = { text: string; style?: "bold" | "italic" | "code"; link?: ChatLink }
export type RichBlock =
  | { kind: "paragraph" | "heading" | "bullet" | "number" | "quote" | "code"; text: string; marker?: string }
  | { kind: "rule" }
  | { kind: "table"; headings: string[]; rows: string[][] }

function formattingRuns(text: string): RichRun[] {
  const parts: RichRun[] = []
  const tokens = /\\([*_`\\])|`([^`\n]+)`|\*\*([^*\n]+)\*\*|(?<![\w*])\*([^*\n]+)\*(?![\w*])|(?<!\w)_([^_\n]+)_(?!\w)/g
  let from = 0
  for (const m of text.matchAll(tokens)) {
    const i = m.index ?? 0
    if (i > from) parts.push({ text: text.slice(from, i) })
    if (m[1]) parts.push({ text: m[1] })
    else if (m[2]) parts.push({ text: m[2], style: "code" })
    else if (m[3] || m[4]) parts.push({ text: m[3] ?? m[4], style: "bold" })
    else parts.push({ text: m[5], style: "italic" })
    from = i + m[0].length
  }
  if (from < text.length) parts.push({ text: text.slice(from) })
  return parts
}

// AI-generated links are untrusted. Only absolute HTTPS destinations without
// credentials, ports, control characters or ambiguous host syntax are actionable.
const campusHosts = new Set(["tobixfuoye.com.ng", "www.tobixfuoye.com.ng", "app.tobixfuoye.com.ng", "unibix.com.ng", "www.unibix.com.ng", "app.unibix.com.ng"])
const examId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const guideSlug = /^[a-z0-9](?:[a-z0-9-]{0,88}[a-z0-9])?$/
export function chatLink(raw: string, title?: string): ChatLink | null {
  if (raw.length > 600 || /[\s\\<>"\u0000-\u001f\u007f]/u.test(raw)) return null
  const match = /^https:\/\/([a-z0-9.-]+)(\/[^?#]*)?(?:\?[^#]*)?(?:#.*)?$/i.exec(raw)
  if (!match) return null
  const host = match[1].toLowerCase()
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(host)) return null
  const path = match[2] || "/"
  let resourcePath: string | undefined
  let label = host
  if (campusHosts.has(host)) {
    const exam = /^\/(?:exam-practice\/(?:exams\/)?|uni\/cbt\/)([^/]+)\/?$/.exec(path)
    const guide = /^\/(?:study-resources\/guides\/|uni\/study\/)([^/]+)\/?$/.exec(path)
    if (exam && examId.test(exam[1])) {
      resourcePath = "/exam-practice/exams/" + exam[1].toLowerCase()
      label = "Open CBT practice"
    } else if (guide && guideSlug.test(guide[1])) {
      resourcePath = "/study-resources/guides/" + guide[1]
      label = "Read study guide"
    } else if (path === "/exam-practice" || path === "/uni/cbt") {
      resourcePath = "/exam-practice"; label = "Browse CBT practice"
    } else if (path === "/study-resources" || path === "/uni/study") {
      resourcePath = "/study-resources"; label = "Browse study guides"
    }
  }
  const supplied = title?.trim().slice(0, 160)
  if (supplied) label = resourcePath ? supplied : supplied + " · " + host
  return { url: raw, host, resourcePath, label }
}

// Link presentation is explicitly enabled only for AI chat. Other rich text
// surfaces remain inert. Native Text never evaluates HTML or markdown.
export function richRuns(text: string, linkify = false): RichRun[] {
  if (!linkify) return formattingRuns(text)
  const out: RichRun[] = []
  // Capture complete markdown links before bare URLs; inline code stays inert.
  // Optional bold wrapper allows **[Course](url)** without visible delimiters.
  const candidates = /\\[*_\x60\\]|\x60[^\x60\n]+\x60|(?:\*\*)?!?\[([^\]\n]{1,200})\]\(([^)\s]{1,600})\)(?:\*\*)?|\*\*([^*\n]+)\*\*|(?<![\w*])\*([^*\n]+)\*(?![\w*])|(?<!\w)_([^_\n]+)_(?!\w)|(?<![\w@/])https:\/\/[^\s<>{}\[\]\x60]+/gi
  let from = 0
  for (const match of text.matchAll(candidates)) {
    const index = match.index ?? 0
    if (index > from) out.push(...formattingRuns(text.slice(from, index)))
    const token = match[0]
    if (token.charCodeAt(0) === 96 || token.charCodeAt(0) === 92) {
      out.push(...formattingRuns(token))
    } else if (match[1] && match[2]) {
      // Images are not loaded, unsafe links are plain text.
      const title = formattingRuns(match[1]).map(run => run.text).join("")
      const link = token.replace(/^\*\*/, "").startsWith("!") ? null : chatLink(match[2], title)
      out.push(link ? { text: link.label, link } : { text: title })
    } else if (match[3] || match[4] || match[5]) {
      const style = match[5] ? "italic" : "bold"
      out.push(...richRuns(match[3] ?? match[4] ?? match[5], true).map(run => ({...run, style: run.style ?? style})))
    } else {
      // Sentence punctuation should not be included in a clickable URL.
      const raw = token.replace(/[.,;:!?*)]+$/, "")
      const link = chatLink(raw)
      out.push(link ? { text: link.label, link } : { text: raw })
      if (raw.length < token.length) out.push({ text: token.slice(raw.length) })
    }
    from = index + token.length
  }
  if (from < text.length) out.push(...formattingRuns(text.slice(from)))
  return out
}

const tableBar = /^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*(?::?-{3,}:?\s*)?\|?\s*$/
const tableCells = (line: string) => line.trim().replace(/^\||\|$/g, "").split("|").map(x => x.trim())

export function richBlocks(text: string): RichBlock[] {
  const lines = text.replace(/\r\n?/g, "\n").trim().split("\n")
  const out: RichBlock[] = []
  let code: string[] | null = null
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    if (/^```[^`]*$/.test(line)) {
      if (code) { if (code.length) out.push({ kind: "code", text: code.join("\n") }); code = null }
      else code = []
      continue
    }
    if (code) { code.push(lines[i]); continue }
    if (!line) continue
    if (line.includes("|") && tableBar.test(lines[i + 1] ?? "")) {
      const headings = tableCells(line)
      const rows: string[][] = []
      i++
      while (i + 1 < lines.length && lines[i + 1].includes("|") && tableCells(lines[i + 1]).length === headings.length) {
        rows.push(tableCells(lines[++i]))
      }
      if (rows.length) out.push({ kind: "table", headings, rows })
      else out.push({ kind: "heading", text: headings.join(" · ") })
      continue
    }
    const title = /^#{1,6}\s+(.+?)\s*#*$/.exec(line)
    const bullet = /^(?:[-+*]|•)\s+(.+)$/.exec(line)
    const number = /^(\d{1,3})[.)]\s+(.+)$/.exec(line)
    const quote = /^>\s+(.+)$/.exec(line)
    if (/^(?:-{3,}|_{3,}|\*{3,})$/.test(line)) out.push({ kind: "rule" })
    else if (title) out.push({ kind: "heading", text: title[1] })
    else if (bullet) out.push({ kind: "bullet", text: bullet[1], marker: "•" })
    else if (number) out.push({ kind: "number", text: number[2], marker: number[1] + "." })
    else if (quote) out.push({ kind: "quote", text: quote[1] })
    else out.push({ kind: "paragraph", text: line })
  }
  if (code?.length) out.push({ kind: "code", text: code.join("\n") })
  return out
}
