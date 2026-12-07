type RequestHeaders = Pick<Headers, "get">

export function isSpeculative(headers: RequestHeaders) {
  return /prefetch|prerender/i.test([headers.get("purpose"), headers.get("sec-purpose")].join(" ")) ||
    headers.get("next-router-prefetch") !== null || headers.get("next-router-segment-prefetch") !== null
}

export function isDownloadPageView(headers: RequestHeaders) {
  if (isSpeculative(headers)) return false
  if (/bot|crawler|spider|headless|preview/i.test(headers.get("user-agent") || "")) return false
  return (headers.get("sec-fetch-mode") === "navigate" && headers.get("sec-fetch-dest") === "document") ||
    (headers.get("rsc") === "1" && headers.get("sec-fetch-mode") === "cors" &&
      headers.get("next-router-state-tree") !== null)
}

export function isInitialApkRequest(headers: RequestHeaders) {
  const range = headers.get("range")
  return !isSpeculative(headers) && (!range || /^bytes=0-\d*$/.test(range)) &&
    !/bot|crawler|spider|headless|preview/i.test(headers.get("user-agent") || "")
}
