const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs")
const ts=require("typescript"),vm=require("node:vm")
const code=path=>fs.readFileSync(path,"utf8")
const exportsObject={}
vm.runInNewContext(ts.transpileModule(code("src/push/notification-policy.ts"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:exportsObject,process:{env:{}}})
const {sharedReplyConsent,replyConsentKey,aiReplyPresence,shouldPresentPush}=exportsObject
const input={enabled:true,explicitEnable:false,saved:false,launchAccepted:false,launchDisclosureAccepted:false,pendingOptOut:false}
test("existing general notification permission alone does not authorize storing a chat in the background",()=>{
 assert.equal(sharedReplyConsent(input),false)
 assert.equal(sharedReplyConsent({...input,launchAccepted:true}),false)
 assert.equal(sharedReplyConsent({...input,launchDisclosureAccepted:true}),false)
 assert.equal(sharedReplyConsent({...input,launchAccepted:true,launchDisclosureAccepted:true}),true)
})
test("ordinary settings enable covers both, explicit prior reply consent carries forward, and opt-out stays off",()=>{
 assert.equal(sharedReplyConsent({...input,saved:true}),true)
 assert.equal(sharedReplyConsent({...input,saved:true,pendingOptOut:true}),false)
 assert.equal(sharedReplyConsent({...input,explicitEnable:true,pendingOptOut:true}),true)
 assert.equal(sharedReplyConsent({...input,enabled:false,explicitEnable:true,saved:true}),false)
 assert.equal(replyConsentKey(" Student@Example.test "),"ai-reply-opt:fuoye:student@example.test")
})
test("there is no separate in-chat switch; General Notifications controls AI job eligibility",()=>{
 const chat=code("src/tobix-ai/index.tsx"),gateway=code("src/official/hub.tsx"),settings=code("src/push/index.tsx")
 assert.doesNotMatch(chat,/setOptIn|Turn on reply alerts/)
 assert.match(settings,/>Notifications<\/Text>/)
 assert.match(settings,/replyAlerts:status==="active"&&replies==="ready"/)
 assert.match(gateway,/useReplyDelivery\(verifiedEmail,replyRequest,replyAlerts,viewingAiChat\)/)
 assert.match(settings,/writeValue\(db,replyConsentKey\(a\.email\),""\)/)
})

test("AI reply alerts show elsewhere in UniBix or outside it, never over a visible chat",()=>{
 assert.equal(aiReplyPresence("active",true),"foreground")
 assert.equal(aiReplyPresence("active",false),"background")
 assert.equal(aiReplyPresence("background",true),"background")
 assert.equal(shouldPresentPush("tobix-ai","active",true),false)
 assert.equal(shouldPresentPush("tobix-ai","active",false),true)
 assert.equal(shouldPresentPush("tobix-ai","background",true),true)
 assert.equal(shouldPresentPush("cbt","active",true),true)
})
