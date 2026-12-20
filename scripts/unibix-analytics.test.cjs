const test = require("node:test")
const assert = require("node:assert/strict")
const ts = require("typescript")
const { readFileSync } = require("node:fs")
const source = readFileSync("lib/unibix/analytics.ts", "utf8")
const js = ts.transpileModule(source, {compilerOptions: {
  module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022
}}).outputText

for (const [name, overrides, enabled] of [
  ["Cloudflare production", {UNIBIX_ANALYTICS_ENV:"production"}, true],
  ["unconfigured preview", {}, false],
  ["staging", {UNIBIX_ANALYTICS_ENV:"staging"}, false],
  ["local", {NODE_ENV:"development", UNIBIX_ANALYTICS_ENV:"production"}, false],
  ["Vercel preview", {VERCEL_ENV:"preview", UNIBIX_ANALYTICS_ENV:"production"}, false],
  ["Vercel production", {VERCEL_ENV:"production"}, true],
]) test(name, async () => {
  const api = {}, calls = [], tasks = []
  const db = {
    rpc(name, payload) { calls.push([name, payload]); return this },
    from(name) { calls.push(name); return this },
    select(){return this}, gte(){return this}, lte(){return this}, order(){return this},
    abortSignal(){ return {data:[]} }
  }
  const deps = {after: fn => tasks.push(fn), createServiceClient: () => db}
  new Function("exports","require","process",js)(api, () => deps, {env:{NODE_ENV:"production", ...overrides}})
  api.trackUniBix("apk_start", 29)
  assert.deepEqual(calls, [])
  if (!enabled) {
    await assert.rejects(api.readUniBixAnalytics(), /preview/)
    assert.equal(tasks.length, 0)
    assert.deepEqual(calls, [])
    return
  }
  await Promise.all(tasks.map(fn => fn()))
  assert.deepEqual((await api.readUniBixAnalytics()).rows, [])
  assert.deepEqual(calls, [["unibix_count_metric",{p_metric:"apk_start",p_build:29}], "unibix_analytics_daily"])
})
