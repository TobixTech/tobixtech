import assert from "node:assert/strict"
import {platformFor, canSuggest,hasInstallableAndroidRelease} from "../components/unibix/install-prompt-policy.ts"
assert.equal(platformFor("iPhone Safari"), "ios")
assert.equal(platformFor("Macintosh Safari", "MacIntel", 5), "ios")
assert.equal(platformFor("Macintosh Safari", "MacIntel", 0), "web")
assert.equal(platformFor("Linux Android 13 Chrome"), "android")
assert.equal(platformFor("Android; wv"), "embedded")
assert.equal(platformFor("iPhone UniBixApp"), "embedded")
for(const path of ["/", "/news/latest","/courses"]) assert.ok(canSuggest(path))
for(const path of ["/exam-practice/123","/account","/news/checkout","/admin","/booking","/uni"]) assert.ok(!canSuggest(path))
assert.equal(hasInstallableAndroidRelease({schema:1,packageId:"com.tobixtech.unibix",release:{fullyAvailable:true,url:"https://example.org/app.apk"}}),false)
