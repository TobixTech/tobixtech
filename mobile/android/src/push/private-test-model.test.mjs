import assert from "node:assert/strict"
import { test } from "node:test"
import { isPrivatePushTest, supportsPrivatePushTest, testPackage, testTitle } from "./private-test-model.ts"

test("phone testing is confined to the private Android APK", () => {
  assert.equal(supportsPrivatePushTest("android",testPackage,"standalone"),true)
  for (const [os,pkg,env] of [["android","com.tobixtech.unibix","standalone"],["android",undefined,"standalone"],["ios",testPackage,"standalone"],["android",testPackage,"storeClient"]]) {
    assert.equal(supportsPrivatePushTest(os,pkg,env),false)
  }
})
test("only specifically titled notifications count as phone-test receipts", () => {
  assert.equal(isPrivatePushTest(testTitle,"request-id"),true)
  assert.equal(isPrivatePushTest("Different announcement","request-id"),false)
  assert.equal(isPrivatePushTest(testTitle,""),false)
})
