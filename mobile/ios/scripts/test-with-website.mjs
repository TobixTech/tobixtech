import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync } from "node:fs"
import { tmpdir } from "node:os"
import { delimiter, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { spawnSync } from "node:child_process"

const mobileRoot = fileURLToPath(new URL("../", import.meta.url))
const websiteRoot = process.argv[2] && resolve(process.argv[2])
if (!websiteRoot || !existsSync(join(websiteRoot, "app/api/unibix/v1/route.ts"))) {
  console.error("Pass the TobixFuoye website checkout path to npm run test:integration -- /path/to/tobixfuoye")
  process.exit(2)
}
if (!existsSync(join(mobileRoot, "node_modules/typescript")) || !existsSync(join(websiteRoot, "node_modules/next"))) {
  console.error("Install the dependencies for both checkouts before running the integration suite.")
  process.exit(2)
}

const workspace = mkdtempSync(join(tmpdir(), "unibix-integration-"))
try {
  for (const item of ["app", "src", "backend", "tests", "android", "assets", "website", "package.json", "app.json", "app.config.ts"]) {
    cpSync(join(mobileRoot, item), join(workspace, item), { recursive: true })
  }
  for (const item of ["app", "lib", "scripts", "content"]) {
    const target = join(workspace, "website", item)
    mkdirSync(target, { recursive: true })
    cpSync(join(websiteRoot, item), target, { recursive: true })
  }
  symlinkSync(join(mobileRoot, "node_modules"), join(workspace, "node_modules"), "junction")
  const result = spawnSync("npm", ["test"], {
    cwd: workspace,
    stdio: "inherit",
    env: { ...process.env, NODE_PATH: [join(websiteRoot, "node_modules"), process.env.NODE_PATH].filter(Boolean).join(delimiter) },
    shell: process.platform === "win32",
  })
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
} finally {
  rmSync(workspace, { recursive: true, force: true })
}
