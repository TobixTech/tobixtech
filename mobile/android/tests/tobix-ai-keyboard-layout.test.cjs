const {test}=require("node:test")
const assert=require("node:assert/strict")
const fs=require("node:fs")
const ts=require("typescript")
const vm=require("node:vm")
const e={}
vm.runInNewContext(ts.transpileModule(fs.readFileSync("src/tobix-ai/keyboard-layout.ts","utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS},
}).outputText,{exports:e})
test("pads only the portion of the Android keyboard not already handled by the window",()=>{
  assert.equal(e.chatKeyboardPadding({visible:true,overlap:345},25),320)
  assert.equal(e.chatKeyboardPadding({visible:true,overlap:0},25),0)
  assert.equal(e.chatKeyboardPadding({visible:true,overlap:10},25),0)
  assert.equal(e.chatKeyboardPadding({visible:false,overlap:345},25),0)
  assert.equal(e.chatKeyboardPadding({visible:true,overlap:Infinity},25),0)
  assert.equal(e.chatKeyboardPadding(null,25),0)
})
test("TobixAI uses the activity safe area and keeps history and schedules behind the composer plus",()=>{
  const source=fs.readFileSync("src/tobix-ai/index.tsx","utf8")
  const workspace=fs.readFileSync("src/campus/workspace.tsx","utf8")
  assert.match(workspace,/if\(view==="tobix-ai"&&tobixAi\) return <TobixAiScreen/)
  assert.doesNotMatch(source,/<Modal/)
  assert.match(source,/paddingBottom:keyboard.padding/)
  assert.match(source,/accessibilityLabel="Chat tools"/)
  assert.match(source,/Chat history/)
  assert.match(source,/Study schedules/)
  assert.match(source,/placeholder="Message TobixAI"/)
})
