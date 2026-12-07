const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const vm = require("node:vm")
const ts = require("typescript")
const test = require("node:test")

function load(file, imports = {}) {
  const source = fs.readFileSync(path.join(__dirname, "..", file), "utf8")
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } })
  const exports = {}
  vm.runInNewContext(outputText, { exports, Headers, Response, Request, process: { env: { UNIBIX_RELEASE_MANAGEMENT: "1" } }, require: (name) => {
    if (!(name in imports)) throw new Error(name)
    return imports[name]
  } })
  return exports
}

const filters = load("lib/unibix/analytics-filters.ts")
test("human navigation counts but known speculative, bot and RSC prefetch traffic does not", () => {
  const page = new Headers({ "sec-fetch-mode": "navigate", "sec-fetch-dest": "document" })
  assert.equal(filters.isDownloadPageView(page), true)
  page.set("sec-purpose", "prefetch;prerender")
  assert.equal(filters.isDownloadPageView(page), false)
  page.delete("sec-purpose")
  page.set("user-agent", "Googlebot")
  assert.equal(filters.isDownloadPageView(page), false)
  const link = new Headers({ rsc: "1", "sec-fetch-mode": "cors", "next-router-state-tree": "test" })
  assert.equal(filters.isDownloadPageView(link), true)
  link.set("next-router-prefetch", "1")
  assert.equal(filters.isDownloadPageView(link), false)
})

test("APK 307 handoff counts once per qualifying request; HEAD, missing releases and range resumes do not", async () => {
  const seen = []
  let available = true
  const release = { build: 24, size: 12345 }
  const name = "unibix-official-test.apk"
  const url = "https://example.com/" + name
  const route = load("app/unibix/download/official/[filename]/route.ts", {
    "@/lib/unibix/release-model": { filename: () => name, MIME: "application/vnd.android.package-archive" },
    "@/lib/unibix/release-storage": {
      apkAvailable: () => available, readState: () => ({ state: { current: release, history: [], paused: false } }),
      downloadObjectUrl: () => "https://example.net/test.apk",
    },
    "@/lib/unibix/analytics-filters": filters,
    "@/lib/unibix/analytics": { trackUniBix: (...args) => seen.push(args) },
  })
  const args = { params: Promise.resolve({ filename: name }) }
  assert.equal((await route.HEAD(new Request(url), args)).status, 200)
  assert.equal((await route.GET(new Request(url, { headers: { Range: "bytes=1024-" } }), args)).status, 307)
  assert.equal((await route.GET(new Request(url, { headers: { "Sec-Purpose": "prefetch" } }), args)).status, 307)
  assert.equal((await route.GET(new Request(url), { params: Promise.resolve({ filename: "missing-release-test.apk" }) })).status, 404)
  assert.deepEqual(seen, [])
  const response = await route.GET(new Request(url), args)
  assert.equal(response.status, 307)
  assert.equal(response.headers.get("location"), "https://example.net/test.apk")
  assert.deepEqual(seen, [["apk_start", 24]])
  available = false
  assert.equal((await route.GET(new Request(url), args)).status, 503)
  assert.equal(seen.length, 1)
})
