import test from "node:test"
import assert from "node:assert/strict"
import { parsePushRoute, pushEndpoint, pushProjectId } from "./model.ts"

test("only app routes may be opened by a push", () => {
  for (const route of ["home", "settings", "guide", "cbt"]) assert.equal(parsePushRoute({route}), route)
  for (const route of ["/admin", "https://evil.test", "tobixfuoye://cbt", "", 1, null]) {
    assert.equal(parsePushRoute({route}), null)
  }
  assert.equal(parsePushRoute(Object.create({route: "home"})), null)
  assert.equal(parsePushRoute(null), null)
})

test("token registration is scoped to the first-party HTTPS endpoint", () => {
  const url = "https://tobixfuoye.com.ng/api/mobile/push/subscriptions"
  assert.equal(pushEndpoint(url), url)
  assert.equal(pushEndpoint("https://www.tobixfuoye.com.ng/api/mobile/push/subscriptions"), "https://www.tobixfuoye.com.ng/api/mobile/push/subscriptions")
  for (const bad of [url.replace("https", "http"), url.replace("com.ng", "com.ng.evil.test"), url.replace("tobixfuoye", "user@tobixfuoye"), url + "?x", url + "#x", url + "/extra", null]) {
    assert.equal(pushEndpoint(bad), null)
  }
})

test("missing or placeholder EAS project ID does not pass", () => {
  assert.equal(pushProjectId("ce0dee8e-bbea-4d08-a417-d54e719ce4c2"), "ce0dee8e-bbea-4d08-a417-d54e719ce4c2")
  for (const bad of ["paste-your-id", "00000000-0000-0000-0000-000000000000", undefined, ""]) {
    assert.equal(pushProjectId(bad), null)
  }
})
