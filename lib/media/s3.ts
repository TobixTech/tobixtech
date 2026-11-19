import "server-only"
import { createHmac, createHash, randomBytes, timingSafeEqual } from "node:crypto"

/** Package-free AWS Signature V4 for R2 and B2 S3-compatible object storage.
 * No storage keys are ever sent to the browser. The browser receives only
 * expiring, single-object signed PUT URLs.
 */
export type StorageProvider = "r2" | "b2"
type Credentials = { endpoint: string; region: string; bucket: string; keyId: string; secret: string }
const encode = (value: string) => encodeURIComponent(value).replace(/[!'()*]/g, ch => "%" + ch.charCodeAt(0).toString(16).toUpperCase())
const hex = (text: string) => createHash("sha256").update(text).digest("hex")
function hmac(key: Buffer | string, input: string): Buffer {
  return createHmac("sha256", key).update(input).digest()
}
function configuration(provider: StorageProvider): Credentials | null {
  const prefix = provider === "r2" ? "R2" : "B2"
  const rawEndpointValue = provider === "r2"
    ? process.env.R2_ENDPOINT || (process.env.R2_ACCOUNT_ID ? `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com` : "")
    : process.env.B2_ENDPOINT
  const rawEndpoint = rawEndpointValue?.trim()
  const region = provider === "r2" ? "auto" : process.env.B2_REGION?.trim()
  // Environment values pasted from dashboards can contain invisible tabs/newlines.
  // Never encode such whitespace into the object URL or SigV4 bucket path.
  const bucket = process.env[`${prefix}_BUCKET`]?.trim()
  const keyId = process.env[`${prefix}_ACCESS_KEY_ID`]?.trim()
  const secret = process.env[`${prefix}_SECRET_ACCESS_KEY`]?.trim()
  if (!rawEndpoint || !region || !bucket || !keyId || !secret) return null
  if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket)) return null
  let endpoint: URL
  try { endpoint = new URL(rawEndpoint) } catch { return null }
  if (endpoint.protocol !== "https:" || endpoint.search || endpoint.hash || endpoint.pathname !== "/") return null
  return {endpoint: endpoint.origin, region, bucket, keyId, secret}
}
/** Only validation category names are returned, never environment values or credentials. */
export function storageConfigIssues(provider: StorageProvider): string[] {
  const prefix = provider === "r2" ? "R2" : "B2"
  const issues: string[] = []
  const required = provider === "r2"
    ? ["R2_BUCKET", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"]
    : ["B2_ENDPOINT", "B2_REGION", "B2_BUCKET", "B2_ACCESS_KEY_ID", "B2_SECRET_ACCESS_KEY"]
  for (const key of required) {
    if (!process.env[key]?.trim()) issues.push(key + " missing")
  }
  if (provider === "r2" && !process.env.R2_ACCOUNT_ID?.trim() && !process.env.R2_ENDPOINT?.trim()) {
    issues.push("R2_ACCOUNT_ID or R2_ENDPOINT missing")
  }
  const bucket = process.env[`${prefix}_BUCKET`]?.trim()
  if (bucket && !/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket)) issues.push(prefix + "_BUCKET invalid format")
  const rawEndpoint = provider === "r2"
    ? process.env.R2_ENDPOINT?.trim() || (process.env.R2_ACCOUNT_ID?.trim() ? `https://${process.env.R2_ACCOUNT_ID.trim()}.r2.cloudflarestorage.com` : "")
    : process.env.B2_ENDPOINT?.trim()
  if (rawEndpoint) {
    try {
      const u = new URL(rawEndpoint)
      if (u.protocol !== "https:" || u.search || u.hash || u.pathname !== "/") issues.push(prefix + "_ENDPOINT invalid URL")
    } catch { issues.push(prefix + "_ENDPOINT invalid URL") }
  }
  if (!issues.length && !configuration(provider)) issues.push(prefix + " configuration invalid")
  return issues
}
export function storageConfigured(provider: StorageProvider): boolean { return configuration(provider) !== null }
export function storageReady(): boolean { return storageConfigured("r2") || storageConfigured("b2") }
export function secureAccessToken(): string { return randomBytes(32).toString("base64url") }
export function hashAccessToken(token: string): string { return hex(token) }
export function matchesAccessToken(token: string, expected: string): boolean {
  if (!token || token.length > 128 || !/^[a-zA-Z0-9_-]+$/.test(token) || !/^[a-f0-9]{64}$/.test(expected)) return false
  return timingSafeEqual(Buffer.from(hex(token), "hex"), Buffer.from(expected, "hex"))
}

export function signedObjectUrl(
  provider: StorageProvider, method: "PUT" | "GET" | "HEAD", key: string, expiresIn = 300,
): string | null {
  const cfg = configuration(provider)
  if (!cfg || !key || key.startsWith("/") || key.includes("..") || key.includes("\\") || key.length > 512) return null
  if (!Number.isInteger(expiresIn) || expiresIn < 1 || expiresIn > 3600) return null
  const now = new Date()
  const timestamp = now.toISOString().replace(/[:-]|\.\d{3}/g, "")
  const day = timestamp.slice(0,8)
  const scope = `${day}/${cfg.region}/s3/aws4_request`
  const endpoint = new URL(cfg.endpoint)
  const uri = "/" + [cfg.bucket, ...key.split("/")].map(encode).join("/")
  const entries = [
    ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential", `${cfg.keyId}/${scope}`],
    ["X-Amz-Date", timestamp],
    ["X-Amz-Expires", String(expiresIn)],
    ["X-Amz-SignedHeaders", "host"],
  ] as const
  const query = entries.map(([k,v]) => `${encode(k)}=${encode(v)}`).sort().join("&")
  const canonical = [method,uri,query,`host:${endpoint.host}\n`,"host","UNSIGNED-PAYLOAD"].join("\n")
  const payload = ["AWS4-HMAC-SHA256",timestamp,scope,hex(canonical)].join("\n")
  const secretDate = hmac("AWS4" + cfg.secret,day)
  const secretRegion = hmac(secretDate,cfg.region)
  const secretService = hmac(secretRegion,"s3")
  const signingKey = hmac(secretService,"aws4_request")
  const signature = createHmac("sha256",signingKey).update(payload).digest("hex")
  return `${cfg.endpoint}${uri}?${query}&X-Amz-Signature=${signature}`
}
export async function objectMetadata(provider: StorageProvider,key: string): Promise<{size: number; contentType: string} | null> {
  const url = signedObjectUrl(provider,"HEAD",key,30)
  if (!url) return null
  try {
    const response = await fetch(url,{method:"HEAD",cache:"no-store",signal:AbortSignal.timeout(8000)})
    if (!response.ok) return null
    return {size:Number(response.headers.get("content-length") || 0),contentType:response.headers.get("content-type") || ""}
  } catch { return null }
}
export async function uploadServerObject(key:string,bytes:Uint8Array,mime:string):Promise<{r2:boolean;b2:boolean}> {
  const upload = async (provider:StorageProvider):Promise<boolean> => {
    const url = signedObjectUrl(provider,"PUT",key,300)
    if (!url) return false
    try {
      const response = await fetch(url,{method:"PUT",headers:{"Content-Type":mime},body:Buffer.from(bytes),cache:"no-store",signal:AbortSignal.timeout(25000)})
      return response.ok
    } catch { return false }
  }
  const [r2,b2]=await Promise.all([upload("r2"),upload("b2")])
  return {r2,b2}
}
