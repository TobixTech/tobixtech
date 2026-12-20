import { execFileSync } from "node:child_process"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import assert from "node:assert/strict"

// Workers Builds runs this from the repository root, with pnpm's local bin on PATH.
// Production database credentials belong to the Worker and are never needed here.
const config = JSON.parse(readFileSync("wrangler.jsonc", "utf8"))
const env = process.env
assert.equal(config.name, "tobixfuoye-cloudflare", "Unexpected Worker target")
assert.equal(config.keep_vars, true)
assert.equal(env.NEXT_PUBLIC_SUPABASE_URL, config.vars.NEXT_PUBLIC_SUPABASE_URL, "Unexpected client database URL")
assert.ok(env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.startsWith("sb_publishable_"), "Missing public Supabase client key")
// Set the analytics binding only in a Cloudflare production branch build.
if(env.WORKERS_CI_BRANCH==="main"&&env.WORKERS_CI_COMMIT_SHA){
  config.vars.UNIBIX_ANALYTICS_ENV="production"
  writeFileSync("wrangler.jsonc",JSON.stringify(config,null,2)+"\n")
}
const git = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim()
assert.match(git, /^[a-f0-9]{40}$/)
if (env.WORKERS_CI_COMMIT_SHA) assert.equal(env.WORKERS_CI_COMMIT_SHA, git)
Object.assign(env, {
  NEXT_PUBLIC_SITE_REVISION: git.slice(0, 12),
  NEXT_TELEMETRY_DISABLED: "1",
  NEXT_PRIVATE_STANDALONE: "true",
  UNIBIX_COMPACT_BUILD: "1",
})
console.log("Checking TobixFUOYE", git)
function run(command, ...args) {
  execFileSync(command, args, { stdio: "inherit", env })
}
for (const check of ["check-release-integrity", "check-study-ui", "security-regressions", "check-cbt-student-flow", "unibix-cbt.test"]) {
  run("node", "scripts/" + check + ".mjs")
}
run("node", "--test", "scripts/booking-authorization.test.cjs", "scripts/unibix-admin.test.cjs", "scripts/unibix-analytics.test.cjs", "scripts/cbt-batch.test.cjs")
run("next", "build")
run("opennextjs-cloudflare", "build", "--skipNextBuild")
for (const path of [config.main, config.assets.directory, ".next/BUILD_ID"]) {
  assert.ok(existsSync(path), "Missing build output " + path)
}
// The native projects are source-only. Reject accidental inclusion in the Worker.
for (const path of ["public/mobile", ".open-next/assets/mobile", ".next/standalone/mobile"]) {
  assert.ok(!existsSync(path), "Unexpected native project in the website output " + path)
}
