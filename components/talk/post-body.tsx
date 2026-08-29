import Link from "next/link"
import type { ReactNode } from "react"
import { ScreeningCalculatorInline } from "@/components/screening-calculator"
import IkehAdBanner from "@/components/ikeh-ad-banner"

/**
 * Lightweight Markdown renderer for Talk thread bodies.
 * ─────────────────────────────────────────────────────
 * Editorial Talk posts (e.g. "FUOYE New VC", "JAMB 2026 Policy
 * Meeting") are written in Markdown to give them real article
 * structure — headings, bold, links, lists, blockquotes. Rendering
 * them as plain <p> tags loses every bit of that hierarchy and tanks
 * both readability AND SEO (Google rewards content with proper H2/H3
 * structure with featured-snippet eligibility).
 *
 * We intentionally avoid pulling in a 50KB Markdown library for what
 * is essentially a constrained dialect. This parser handles:
 *   • # / ## / ### headings
 *   • **bold** and *italic*
 *   • `inline code`
 *   • [text](/path) and [text](https://...) links
 *     (internal links use next/link for client navigation + prefetch)
 *   • - / * unordered lists
 *   • 1. / 2. ordered lists
 *   • > blockquotes
 *   • horizontal rule "---"
 *   • Plain paragraphs separated by blank lines
 *
 * Anything more exotic (tables, images, raw HTML) is intentionally
 * rendered as plain text — we don't want author input piping HTML
 * through React's `dangerouslySetInnerHTML` and creating an XSS hole.
 */

// ───────────────────────────────────────────────────────────────────
// Inline formatting (bold / italic / inline code / links)
// Order matters: links first (they may contain *), then code (literal),
// then bold (**), then italic (*).
// ───────────────────────────────────────────────────────────────────
function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let remaining = text
  let i = 0

  // Combined regex (in priority order):
  //   1. $Cal$  — custom Tobix shortcode that renders a clickable
  //      "Calculate your screening points" trigger. Authors can drop
  //      $Cal$ anywhere in a post body and it becomes a live button.
  //      Optional label form: $Cal: My label$ overrides the default
  //      link text. Matched FIRST so it doesn't get swallowed by the
  //      bold/italic asterisk patterns.
  //   2. [text](href)
  //   3. `inline code`
  //   4. **bold**
  //   5. *italic*
  const pattern =
    /\$Cal(?::\s*([^$]+))?\$|\[([^\]]+)\]\(([^)\s]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*/

  while (remaining.length > 0) {
    const match = pattern.exec(remaining)
    if (!match) {
      nodes.push(remaining)
      break
    }

    if (match.index > 0) {
      nodes.push(remaining.slice(0, match.index))
    }

    const [whole, calLabel, linkText, linkHref, codeText, boldText, italicText] = match
    const k = `${keyPrefix}-${i++}`

    // The $Cal$ shortcode — capture group 1 = optional label.
    // We test on `whole` so an empty $Cal$ (no label) still matches.
    if (whole.startsWith("$Cal")) {
      nodes.push(
        <ScreeningCalculatorInline key={k}>
          {calLabel ? calLabel.trim() : undefined}
        </ScreeningCalculatorInline>,
      )
    } else if (linkText && linkHref) {
      const isInternal = linkHref.startsWith("/")
      if (isInternal) {
        nodes.push(
          <Link
            key={k}
            href={linkHref}
            className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2 decoration-cyan-400/40 hover:decoration-cyan-400 transition-colors"
          >
            {linkText}
          </Link>,
        )
      } else {
        nodes.push(
          <a
            key={k}
            href={linkHref}
            target="_blank"
            rel="noopener noreferrer"
            className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2 decoration-cyan-400/40 hover:decoration-cyan-400 transition-colors"
          >
            {linkText}
          </a>,
        )
      }
    } else if (codeText) {
      nodes.push(
        <code
          key={k}
          className="text-cyan-300 bg-cyan-400/10 border border-cyan-400/15 rounded px-1.5 py-0.5 text-[0.85em] font-mono"
        >
          {codeText}
        </code>,
      )
    } else if (boldText) {
      nodes.push(
        <strong key={k} className="font-bold text-white">
          {boldText}
        </strong>,
      )
    } else if (italicText) {
      nodes.push(
        <em key={k} className="italic">
          {italicText}
        </em>,
      )
    }

    remaining = remaining.slice(match.index + whole.length)
  }

  return nodes
}

// ───────────────────────────────────────────────────────────────────
// Block-level renderer
// ───────────────────────────────────────────────────────────────────
export function PostBody({ body }: { body: string }) {
  if (!body) return null

  // Normalise line endings, strip trailing whitespace per line.
  const lines = body.replace(/\r\n/g, "\n").split("\n")

  const blocks: ReactNode[] = []
  let listBuffer: { ordered: boolean; items: string[] } | null = null
  let quoteBuffer: string[] = []
  let paraBuffer: string[] = []

  function flushList(key: string) {
    if (!listBuffer) return
    const { ordered, items } = listBuffer
    const Tag = ordered ? "ol" : "ul"
    blocks.push(
      <Tag
        key={key}
        className={
          ordered
            ? "list-decimal list-outside ml-6 space-y-2 my-5 text-gray-300 leading-relaxed marker:text-cyan-400"
            : "list-disc list-outside ml-6 space-y-2 my-5 text-gray-300 leading-relaxed marker:text-cyan-400"
        }
      >
        {items.map((it, i) => (
          <li key={i}>{renderInline(it, `${key}-li-${i}`)}</li>
        ))}
      </Tag>,
    )
    listBuffer = null
  }

  function flushQuote(key: string) {
    if (quoteBuffer.length === 0) return
    const text = quoteBuffer.join(" ")
    blocks.push(
      <blockquote
        key={key}
        className="border-l-4 border-cyan-400/60 bg-cyan-400/5 pl-4 pr-3 py-3 my-5 rounded-r-lg text-gray-300 italic leading-relaxed"
      >
        {renderInline(text, `${key}-q`)}
      </blockquote>,
    )
    quoteBuffer = []
  }

  function flushPara(key: string) {
    if (paraBuffer.length === 0) return
    const text = paraBuffer.join(" ")
    blocks.push(
      <p key={key} className="text-gray-300 leading-relaxed my-4 text-pretty">
        {renderInline(text, `${key}-p`)}
      </p>,
    )
    paraBuffer = []
  }

  function flushAll(key: string) {
    flushPara(`${key}-p`)
    flushList(`${key}-l`)
    flushQuote(`${key}-q`)
  }

  for (let idx = 0; idx < lines.length; idx++) {
    const raw = lines[idx]
    const line = raw.trimEnd()
    const trimmed = line.trim()

    // Authors can place /ADS\\ in a post to request an inline sponsored slot.
    if (/^\/ADS\\?$/i.test(trimmed)) {
      flushAll(`b-${idx}`)
      blocks.push(
        <IkehAdBanner key={`ad-${idx}`} variant="card" target="talk_post" dismissKey={`talk-post-ad-${idx}`} />,
      )
      continue
    }

    // Blank line → close all open blocks
    if (trimmed === "") {
      flushAll(`b-${idx}`)
      continue
    }

    // Horizontal rule
    if (/^---+$/.test(trimmed)) {
      flushAll(`b-${idx}`)
      blocks.push(<hr key={`hr-${idx}`} className="border-white/10 my-8" />)
      continue
    }

    // Headings
    const h3Match = /^###\s+(.+)$/.exec(trimmed)
    const h2Match = /^##\s+(.+)$/.exec(trimmed)
    const h1Match = /^#\s+(.+)$/.exec(trimmed)
    if (h3Match || h2Match || h1Match) {
      flushAll(`b-${idx}`)
      const text = (h3Match ?? h2Match ?? h1Match)![1]
      const inline = renderInline(text, `h-${idx}`)
      if (h1Match) {
        blocks.push(
          <h2 key={`h-${idx}`} className="text-white text-xl md:text-2xl font-bold mt-9 mb-4 text-balance">
            {inline}
          </h2>,
        )
      } else if (h2Match) {
        blocks.push(
          <h2
            key={`h-${idx}`}
            className="text-white text-lg md:text-xl font-bold mt-8 mb-3 text-balance border-l-2 border-cyan-400 pl-3"
          >
            {inline}
          </h2>,
        )
      } else {
        blocks.push(
          <h3 key={`h-${idx}`} className="text-white text-base md:text-lg font-bold mt-6 mb-2 text-balance">
            {inline}
          </h3>,
        )
      }
      continue
    }

    // Blockquote
    const quoteMatch = /^>\s?(.*)$/.exec(trimmed)
    if (quoteMatch) {
      flushPara(`b-${idx}-p`)
      flushList(`b-${idx}-l`)
      quoteBuffer.push(quoteMatch[1])
      continue
    }

    // Ordered list
    const olMatch = /^(\d+)\.\s+(.+)$/.exec(trimmed)
    if (olMatch) {
      flushPara(`b-${idx}-p`)
      flushQuote(`b-${idx}-q`)
      if (!listBuffer || !listBuffer.ordered) {
        flushList(`b-${idx}-prevlist`)
        listBuffer = { ordered: true, items: [] }
      }
      listBuffer.items.push(olMatch[2])
      continue
    }

    // Unordered list
    const ulMatch = /^[-*]\s+(.+)$/.exec(trimmed)
    if (ulMatch) {
      flushPara(`b-${idx}-p`)
      flushQuote(`b-${idx}-q`)
      if (!listBuffer || listBuffer.ordered) {
        flushList(`b-${idx}-prevlist`)
        listBuffer = { ordered: false, items: [] }
      }
      listBuffer.items.push(ulMatch[1])
      continue
    }

    // Default: paragraph text. Close lists/quotes if we were in one.
    flushList(`b-${idx}-l`)
    flushQuote(`b-${idx}-q`)
    paraBuffer.push(trimmed)
  }

  // EOF: flush remaining buffers.
  flushAll("eof")

  return <>{blocks}</>
}
