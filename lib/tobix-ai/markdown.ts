/**
 * A small, deliberately HTML-free subset of Markdown for streamed assistant replies.
 * The renderer creates React text nodes only, with explicitly validated link targets.
 */
export type Inline =
  | { kind: "text" | "code"; text: string }
  | { kind: "strong" | "em"; children: Inline[] }
  | { kind: "link"; label: string; href: string; external: boolean; host: string }

export type MessageBlock =
  | { kind: "paragraph" | "heading" | "quote"; text: string }
  | { kind: "code"; text: string; language: string }
  | { kind: "list"; ordered: boolean; start: number; items: string[] }

const SITE_HOSTS = new Set(["tobixfuoye.com.ng", "www.tobixfuoye.com.ng", "app.unibix.com.ng", "unibix.com.ng", "www.unibix.com.ng"])
const TRUSTED_PATH_HOST = "https://tobixfuoye.com.ng"
const MAX_DEPTH = 4

function linkTarget(raw: string): { href: string; external: boolean; host: string; path: string } | null {
  if (/[\u0000-\u0020\u007f\\]/.test(raw)) return null
  const relative = raw.startsWith("/") && !raw.startsWith("//")
  if (!relative && !/^https?:\/\//i.test(raw)) return null
  try {
    const url = new URL(raw, TRUSTED_PATH_HOST)
    if (url.protocol !== "http:" && url.protocol !== "https:") return null
    if (url.username || url.password || !url.hostname) return null
    return { href: relative ? raw : url.href, host: url.hostname, path: url.pathname, external: !SITE_HOSTS.has(url.hostname) || !!url.port }
  } catch {
    return null
  }
}

function compactLabel(link: NonNullable<ReturnType<typeof linkTarget>>): string {
  if (!link.external) {
    if (/^\/exam-practice(?:\/|$)/.test(link.path)) return "Open CBT practice"
    if (/^\/study-resources(?:\/|$)/.test(link.path)) return "Open study guide"
    if (/^\/weekly-cbt(?:\/|$)/.test(link.path)) return "Open weekly challenge"
    if (/^\/accommodation(?:\/|$)/.test(link.path)) return "View accommodation"
    if (/^\/unibix(?:\/|$)/.test(link.path)) return "Open UniBix"
    if (/^\/courses?(?:\/|$)/.test(link.path)) return "View course"
  }
  return link.host
}

export function parseInline(text: string, pending = false, depth = 0): Inline[] {
  if (depth >= MAX_DEPTH) return [{ kind: "text", text }]
  const tokens: Inline[] = []
  // Single-line code, emphasis, explicit links and bare URLs. HTML remains text.
  const pattern = /(\x60[^\x60\n]+\x60)|(\*\*[^*\n]+\*\*|__[^_\n]+__)|(\*[^*\n]+\*|_[^_\n]+_)|\[([^\]\n]{1,300})\]\(([^)\n]+)\)|(https?:\/\/[^\s<>"'\x60]+)/gi
  let cursor = 0
  for (const match of text.matchAll(pattern)) {
    const i = match.index ?? 0
    if (i > cursor) tokens.push({ kind: "text", text: text.slice(cursor, i) })
    const value = match[0]
    cursor = i + value.length
    if (match[1]) {
      tokens.push({ kind: "code", text: value.slice(1, -1) })
    } else if (match[2] || match[3]) {
      const strong = !!match[2]
      const n = strong ? 2 : 1
      tokens.push({ kind: strong ? "strong" : "em", children: parseInline(value.slice(n, -n), pending && cursor === text.length, depth + 1) })
    } else {
      let raw = match[5] ?? match[6]
      let suffix = ""
      if (match[6]) {
        // Exclude sentence punctuation, including unmatched closing parentheses.
        while (/[.,;:!?]$/.test(raw) || (raw.endsWith(")") && (raw.match(/\)/g)?.length ?? 0) > (raw.match(/\(/g)?.length ?? 0))) {
          suffix = raw.slice(-1) + suffix
          raw = raw.slice(0, -1)
        }
      }
      const target = linkTarget(raw)
      if (!target) {
        tokens.push({ kind: "text", text: value })
      } else if (pending && match[6] && cursor === text.length && !suffix) {
        // A streaming URL may not have finished yet. Never offer a partial destination.
        tokens.push({ kind: "text", text: "Link loading…" })
      } else {
        const explicit = match[4]?.trim()
        const label = explicit && !/^https?:\/\//i.test(explicit)
          ? explicit : compactLabel(target)
        tokens.push({ kind: "link", label, href: target.href, host: target.host, external: target.external })
        if (suffix) tokens.push({ kind: "text", text: suffix })
      }
    }
  }
  if (cursor < text.length) tokens.push({ kind: "text", text: text.slice(cursor) })
  return tokens
}

export function parseMessage(text: string): MessageBlock[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n")
  const blocks: MessageBlock[] = []
  let paragraph: string[] = []
  let list: { kind: "list"; ordered: boolean; start: number; items: string[] } | null = null
  let code: { kind: "code"; text: string; language: string } | null = null
  let codeLines: string[] = []
  const flush = () => {
    if (paragraph.length) { blocks.push({ kind: "paragraph", text: paragraph.join("\n") }); paragraph = [] }
    if (list) { blocks.push(list); list = null }
  }
  const closeCode = () => {
    if (code) blocks.push({ ...code, text: codeLines.join("\n") })
    code = null
    codeLines = []
  }
  for (const line of lines) {
    const fence = line.match(/^\s*\x60{3,}\s*([\w+-]*)\s*$/)
    if (code) {
      if (fence && !fence[1]) closeCode()
      else codeLines.push(line)
      continue
    }
    if (fence) {
      flush()
      code = { kind: "code", text: "", language: fence[1] }
      continue
    }
    if (!line.trim()) { flush(); continue }
    const heading = line.match(/^ {0,3}#{1,6}\s+(.+)$/)
    if (heading) { flush(); blocks.push({ kind: "heading", text: heading[1] }); continue }
    const quote = line.match(/^ {0,3}>\s?(.*)$/)
    if (quote) { flush(); blocks.push({ kind: "quote", text: quote[1] }); continue }
    const item = line.match(/^\s*(?:([-*+])|(\d{1,9})[.)])\s+(.+)$/)
    if (item) {
      const ordered = !!item[2]
      if (!list || list.ordered !== ordered) {
        flush()
        list = { kind: "list", ordered, start: Number(item[2] || 1), items: [] }
      }
      list.items.push(item[3])
      continue
    }
    if (list) {
      // Wrapped model-generated list lines remain part of their preceding item.
      list.items[list.items.length - 1] += "\n" + line.trim()
    } else {
      paragraph.push(line)
    }
  }
  closeCode()
  flush()
  return blocks
}
