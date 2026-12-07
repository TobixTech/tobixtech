// Never send or render an operator-provided URL. Build from a validated public media ID.
const base = "https://tobixfuoye.com.ng/api/media/"
const idPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export function pushImageId(input: string): string | null {
  const value = input.trim()
  const id = value.startsWith(base) ? value.slice(base.length) : value
  return idPattern.test(id) ? id.toLowerCase() : null
}

export function pushImageUrl(id: string): string | null {
  return idPattern.test(id) ? base + id.toLowerCase() : null
}
