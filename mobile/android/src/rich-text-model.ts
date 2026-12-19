export type RichRun = { text: string; style?: "bold" | "italic" | "code" }
export type RichBlock =
  | { kind: "paragraph" | "heading" | "bullet" | "number" | "quote" | "code"; text: string; marker?: string }
  | { kind: "rule" }
  | { kind: "table"; headings: string[]; rows: string[][] }

export function richRuns(text: string): RichRun[] {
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

const tableBar = /^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*(?::?-{3,}:?\s*)?\|?\s*$/
const tableCells = (line: string) => line.trim().replace(/^\||\|$/g, "").split("|").map(x => x.trim())

export function richBlocks(text: string): RichBlock[] {
  const lines = text.replace(/\r\n?/g, "\n").trim().split("\n")
  const out: RichBlock[] = []
  let code: string[] | null = null
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    if (/^```\w*\s*$/.test(line)) {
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
