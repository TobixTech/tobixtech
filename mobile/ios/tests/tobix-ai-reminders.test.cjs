const { readFileSync } = require("node:fs")
const { test } = require("node:test")
const assert = require("node:assert/strict")
const ts = require("typescript")
const vm = require("node:vm")

function load(file, modules = {}, timers={setTimeout,clearTimeout}) {
  const exports = {}
  const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  })
  vm.runInNewContext(outputText, {
    exports, Date, Intl, ...timers, require: (name) => {
      if (Object.hasOwn(modules, name)) return modules[name]
      throw Error("unexpected module")
    },
  })
  return exports
}

const m = load("src/tobix-ai/reminders-model.ts")
const now = new Date(2026, 11, 7, 13, 7, 1)

test("a direct study reminder produces an exact confirmation, not a scheduled notification", () => {
  const relative = m.parseReadingReminder("Remind me to study in 30 minutes.", now)
  assert.equal(relative.kind, "confirm")
  assert.equal(relative.at.getTime(), now.getTime() + 30 * 60_000)
  const tomorrow = m.parseReadingReminder("Could you set a reading alarm tomorrow at 7 pm?", now)
  assert.equal(tomorrow.kind, "confirm")
  assert.equal(tomorrow.at.getTime(), new Date(2026, 11, 8, 19).getTime())
  assert.match(m.formatReadingReminder(tomorrow.at), /2026/)
  assert.equal(m.parseReadingReminder("Set an alarm at 19:00", now).kind, "confirm")
})

test("missing, ambiguous, out-of-range, repeating and unsupported dates fail safe", () => {
  for (const request of [
    "Remind me to read",
    "Remind me to study at 7",
    "Remind me to study at 7:30",
    "Remind me to study at 7 am",
    "Remind me to study every day at 7 pm",
    "Remind me to study at 7 pm UTC",
    "Remind me to study in 400 hours",
    "Remind me to study today at 7 pm or 9 pm",
    "Remind me to study at 7 pm on 24 December",
    "Remind me to study the day after tomorrow at 7 pm",
    "Remind me to study at 7 pm and at 9",
  ]) assert.equal(m.parseReadingReminder(request, now).kind, "needs-time", request)
  assert.equal(m.parseReadingReminder("How do I set an alarm for study?", now).kind, "none")
  assert.equal(m.parseReadingReminder("How do I compare FUOYE rooms?", now).kind, "none")
  assert.equal(m.parseReadingReminder("Remind me to pay my rent at 7 pm", now).kind, "none")
  assert.equal(m.parseReadingReminder("Remind me tomorrow to pay my rent at 7 pm", now).kind, "none")
})

const fixture = ({ platform = "android", permission = true, canAskAgain = false, blocked = false, error = false, schedule = [], listError = false, unresponsive = false, rejectCancel = [], nativeSchedules } = {}) => {
  const calls = []
  const n = {
    AndroidImportance: { NONE: 0, DEFAULT: 3 }, SchedulableTriggerInputTypes: { DATE: "date" },
    setNotificationChannelAsync: async (...args) => { calls.push(["channel", ...args]) },
    getPermissionsAsync: async () => ({ granted: permission, canAskAgain }),
    requestPermissionsAsync: async () => { calls.push(["ask"]); return { granted: true } },
    getNotificationChannelAsync: async () => ({ importance: blocked ? 0 : 3 }),
    getAllScheduledNotificationsAsync: async () => {
      if (listError) throw Error("queue unavailable")
      if (unresponsive) return new Promise(()=>{})
      return schedule
    },
    cancelScheduledNotificationAsync: async (id) => { calls.push(["cancel", id]); if(rejectCancel.includes(id))throw Error("cancel failed") },
    scheduleNotificationAsync: async (configuration) => {
      calls.push(["schedule", configuration])
      if (error) throw Error("mock scheduling failed")
      return "mock-reminder"
    },
  }
  return { calls, reminders: load("src/tobix-ai/reminders.ts", {
    "react-native": { Platform: { OS: platform },NativeModules:{UnibixStudySchedules:nativeSchedules} }, "expo-notifications": n, "./reminders-model": m,
  }, unresponsive?{setTimeout:(fn)=>setTimeout(fn,1),clearTimeout}:undefined) }
}

test("confirmed scheduling is local and does not expose the student's prompt", async () => {
  const f = fixture({ permission: false, canAskAgain: true })
  const at = new Date(Date.now() + 60_000)
  const result = await f.reminders.scheduleReadingReminder(at)
  assert.equal(result.kind, "scheduled")
  assert.equal(result.id, "mock-reminder")
  assert.deepEqual(f.calls.map(c => c[0]), ["channel", "ask", "schedule"])
  const request = f.calls[2][1]
  assert.equal(request.trigger.channelId, "unibix-study-reminders")
  assert.equal(request.trigger.date.getTime(), at.getTime())
  assert.equal(request.trigger.delivery, "bestEffort")
  assert.equal(request.content.data.kind, "unibix-study-reminder")
})

test("unsupported platforms, denied permissions, expired timestamps and errors do not claim success", async () => {
  const at = new Date(Date.now() + 60_000)
  for (const [options, kind] of [
    [{ platform: "web" }, "unavailable"],
    [{ permission: false }, "permission-denied"],
    [{ blocked: true }, "permission-denied"],
    [{ error: true }, "unavailable"],
  ]) assert.equal((await fixture(options).reminders.scheduleReadingReminder(at)).kind, kind)
  const f = fixture()
  assert.equal((await f.reminders.scheduleReadingReminder(new Date(Date.now() - 1))).kind, "expired")
  assert.equal(f.calls.length, 0)
})


test("only the native Android local study notification queue is listed and can be canceled", async () => {
  const now = Date.now()
  const example = (identifier, value, channelId = "unibix-study-reminders", kind = "unibix-study-reminder", type = "date") => ({
    identifier, content: { data: { kind } }, trigger: { type, channelId, value },
  })
  const s = fixture({ schedule: [
    example("later", now + 520_000),
    example("first", now + 60_000),
    example("campus-announcement", now + 120_000, "unibix-fuoye-announcements"),
    example("unknown-kind", now + 120_000, undefined, "other"),
    example("invalid-date", Infinity),
    example("wrong-trigger", now + 120_000, undefined, undefined, "weekly"),
  ] })
  const list = await s.reminders.listReadingReminders()
  assert.equal(list.kind, "ready")
  assert.equal(JSON.stringify(list.items.map(x => x.id)), JSON.stringify(["first", "later"]))
  assert.equal(list.items[0].at.getTime(), now + 60_000)
  assert.equal(await s.reminders.cancelReadingReminder("campus-announcement"), "not-found")
  assert.equal(await s.reminders.cancelReadingReminder("first"), "canceled")
  assert.deepEqual(s.calls, [["cancel", "first"]])
  for (const unsupported of [fixture({ platform: "web" }), fixture({ listError: true })]) {
    assert.equal((await unsupported.reminders.listReadingReminders()).kind, "unavailable")
    assert.equal(await unsupported.reminders.cancelReadingReminder("first"), "unavailable")
    assert.deepEqual(unsupported.calls, [])
  }
})


test("rescheduling keeps the old reminder until a checked replacement is scheduled", async () => {
  const at = new Date(Date.now() + 600_000)
  const old = {identifier:"old",content:{data:{kind:"unibix-study-reminder"}},
    trigger:{type:"date",channelId:"unibix-study-reminders",value:Date.now()+300_000}}
  let f=fixture({schedule:[old]})
  assert.equal((await f.reminders.replaceReadingReminder("old",at)).kind,"scheduled")
  assert.deepEqual(f.calls.map(x=>x[0]),["channel","schedule","cancel"])
  f=fixture({schedule:[old],error:true})
  assert.equal((await f.reminders.replaceReadingReminder("old",at)).kind,"unavailable")
  assert.equal(f.calls.some(x=>x[0]==="cancel"),false)
  f=fixture({schedule:[old],rejectCancel:["old"]})
  assert.equal((await f.reminders.replaceReadingReminder("old",at)).kind,"unavailable")
  assert.deepEqual(f.calls.filter(x=>x[0]==="cancel"),[["cancel","old"],["cancel","mock-reminder"]])
  f=fixture({schedule:[old],rejectCancel:["old","mock-reminder"]})
  assert.equal((await f.reminders.replaceReadingReminder("old",at)).kind,"rollback-uncertain")
  f=fixture({schedule:[old]})
  assert.equal((await f.reminders.replaceReadingReminder("not-a-study-reminder",at)).kind,"unavailable")
  assert.deepEqual(f.calls,[])
})


test("an Android queue that never responds does not leave Schedules spinning",async()=>{
  const f=fixture({unresponsive:true})
  assert.equal((await f.reminders.listReadingReminders()).kind,"unavailable")
})


test("reads the native study-only schedule store when Expo listing does not respond",async()=>{
  const when=Date.now()+300000
  const f=fixture({unresponsive:true,nativeSchedules:{
    listStudySchedules:async()=>[{id:"native-old",at:when},{id:"bad",at:"not-a-date"}],
    cancelStudySchedule:async(id)=>id==="native-old",
  }})
  const result=await f.reminders.listReadingReminders()
  assert.equal(result.kind,"ready")
  assert.equal(result.items.length,1)
  assert.equal(result.items[0].id,"native-old")
  assert.equal(result.items[0].at.getTime(),when)
  assert.equal(await f.reminders.cancelReadingReminder("native-old"),"canceled")
  assert.equal(await f.reminders.cancelReadingReminder("other-notification"),"not-found")
})

test("an allowed Android reminder uses one native call with only the confirmed timestamp",async()=>{
 const received=[]
 const f=fixture({nativeSchedules:{scheduleStudyReminder:async(...args)=>{received.push(...args);return {kind:"scheduled",id:"native-1"}}}})
 const at=new Date(Date.now()+60000)
 const result=await f.reminders.scheduleReadingReminder(at)
 assert.equal(result.kind,"scheduled")
 assert.equal(result.id,"native-1")
 assert.deepEqual(received,[at.getTime()])
 assert.deepEqual(f.calls,[])
})

test("first permission prompt retries only on grant; a blocked channel or uncertain error does not retry",async()=>{
 let attempts=0
 const f=fixture({permission:false,canAskAgain:true,nativeSchedules:{scheduleStudyReminder:async()=>++attempts===1?{kind:"permission-denied"}:{kind:"scheduled",id:"native-2"}}})
 assert.equal((await f.reminders.scheduleReadingReminder(new Date(Date.now()+60000))).kind,"scheduled")
 assert.equal(attempts,2)
 assert.deepEqual(f.calls,[["ask"]])
 for(const kind of ["permission-denied","unavailable"]){
  let count=0
  const blocked=fixture({nativeSchedules:{scheduleStudyReminder:async()=>{count++;return {kind}}}})
  assert.equal((await blocked.reminders.scheduleReadingReminder(new Date(Date.now()+60000))).kind,kind)
  assert.equal(count,1)
  assert.deepEqual(blocked.calls,[])
 }
})

test("both Firebase push and Expo local reminders use the custom monochrome icon",()=>{
 const xml=readFileSync("android/app/src/main/AndroidManifest.xml","utf8")
 for(const name of ["com.google.firebase.messaging.default_notification_icon","expo.modules.notifications.default_notification_icon"])
   assert.ok(xml.includes('android:name="'+name+'" android:resource="@drawable/notification_icon"'))
 const c=JSON.parse(readFileSync("app.json","utf8"))
 assert.equal(c.expo.plugins.find(p=>Array.isArray(p)&&p[0]==="expo-notifications")[1].icon,"./assets/unibix-notification.png")
 for(const [folder,size] of [["mdpi",24],["hdpi",36],["xhdpi",48],["xxhdpi",72],["xxxhdpi",96]]){
  const png=readFileSync("android/app/src/main/res/drawable-"+folder+"/notification_icon.png")
  assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);assert.equal(png.readUInt8(25),6)
 }
})
