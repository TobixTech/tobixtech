/**
 * IndexNow auto-ping
 * ──────────────────
 * IndexNow is a free protocol that lets us proactively tell Bing,
 * Yandex, Naver, Seznam (and Google via Bing's index sharing) about
 * URLs the moment new content appears. Without it, search engines have
 * to wait until they decide to recrawl — which can take days. With it,
 * fresh `/talk/[slug]` threads and reply updates are typically indexed
 * within minutes.
 *
 * Setup:
 *   1. Set INDEXNOW_KEY in env (any string, 8–128 chars, hex/letters/dashes).
 *   2. Set NEXT_PUBLIC_SITE_URL (or rely on the default below).
 *   3. The key file is served by app/api/indexnow-key/route.ts so
 *      search engines can verify ownership without us hosting a static file.
 *
 * If INDEXNOW_KEY is not configured we silently no-op so the rest of the
 * app keeps working — search-engine notifications are non-critical.
 */

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://tobixfuoye.com.ng"
).replace(/\/+$/, "")

/**
 * Default fallback so the helper still works in development. Swap with
 * a unique value via the INDEXNOW_KEY env var in production. The key
 * is public — its only role is anti-spam, not authentication.
 */
const INDEXNOW_KEY = process.env.INDEXNOW_KEY?.trim()

export function getIndexNowKey(): string {
  return INDEXNOW_KEY ?? ""
}

export function getIndexNowKeyLocation(): string {
  return `${SITE_URL}/api/indexnow-key`
}

/**
 * Fire-and-forget submission of one or more URLs to the IndexNow API.
 * We never block the user request on this — failures are logged and
 * swallowed so a flaky network or API outage can't break commenting.
 *
 * @param urls Absolute URLs (e.g. https://tobixfuoye.com.ng/talk/abc).
 *             Relative paths are auto-prefixed with SITE_URL.
 */
export async function pingIndexNow(urls: string | string[]): Promise<void> {
  const list = (Array.isArray(urls) ? urls : [urls])
    .map((u) => (u.startsWith("http") ? u : `${SITE_URL}${u.startsWith("/") ? u : `/${u}`}`))
    .filter(Boolean)

  // IndexNow is optional. Never call the external endpoint with a fallback or
  // missing key; this avoids noisy timeouts and invalid submissions.
  const key = getIndexNowKey()
  if (list.length === 0 || !key) return

  const host = new URL(SITE_URL).host

  const payload = {
    host,
    key,
    keyLocation: getIndexNowKeyLocation(),
    urlList: list,
  }

  try {
    const res = await fetch("https://api.indexnow.org/IndexNow", {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
      // Don't keep the request handler hanging on this — IndexNow is
      // generally fast (200ms) but we cap it just in case.
      signal: AbortSignal.timeout?.(3500),
    })
    if (!res.ok && res.status !== 202) {
      console.warn("[indexnow] non-success", res.status, await res.text().catch(() => ""))
    }
  } catch (err) {
    console.warn("[indexnow] ping failed (non-fatal):", err)
  }
}
