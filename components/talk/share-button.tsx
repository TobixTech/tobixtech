"use client"

/**
 * Talk thread share button.
 *
 * Tries the native Web Share API first (which on mobile pops up the
 * system sheet — WhatsApp, Twitter, copy link, etc., exactly what
 * Nigerian students reach for). Falls back to clipboard copy with a
 * subtle "Copied!" confirmation when Web Share isn't available
 * (desktop browsers, older Android WebViews).
 *
 * Encourages sharing of indexable URLs, which is one of the strongest
 * ranking signals Google uses for the new "Discussions and forums"
 * rich result.
 */

import { useState } from "react"
import { Share2, Check } from "lucide-react"

interface ShareButtonProps {
  title: string
  url: string
  text?: string
}

export function ShareButton({ title, url, text }: ShareButtonProps) {
  const [copied, setCopied] = useState(false)

  async function handleShare() {
    const shareData = {
      title,
      url,
      text: text ?? `${title} — Talk to Tobix on Tobix Tech`,
    }

    // Prefer the native share sheet — far better UX on mobile.
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share(shareData)
        return
      } catch {
        // User cancelled or share failed — fall through to clipboard.
      }
    }

    // Clipboard fallback.
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Last-ditch fallback: prompt-style fallback. Rare path.
      window.prompt("Copy this link", url)
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-cyan-400 bg-white/5 hover:bg-cyan-400/10 border border-white/10 hover:border-cyan-400/30 px-3 py-1.5 rounded-full transition-colors"
      aria-label="Share this thread"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-cyan-400" />
          <span className="text-cyan-400">Link copied</span>
        </>
      ) : (
        <>
          <Share2 className="h-3.5 w-3.5" />
          <span>Share</span>
        </>
      )}
    </button>
  )
}
