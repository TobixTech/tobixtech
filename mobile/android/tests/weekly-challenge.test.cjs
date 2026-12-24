const test=require("node:test")
const assert=require("node:assert/strict")
const {readStatus,readAttempt,safeAnswers,trackArgs,trackFor,activeChallenge}=require("../src/cbt/weekly-challenge-model.ts")
const P="5a0e10ad-561e-45e5-8a5a-9fdbab98b807",S="6a0e10ad-561e-45e5-8a5a-9fdbab98b807",A="7a0e10ad-561e-45e5-8a5a-9fdbab98b807"
const now="2026-12-25T07:00:00Z",end="2026-12-25T07:15:00Z"
const round={title:"Christmas challenge",state:"open",opens_at:now,closes_at:end,duration_seconds:900}
const mixed={id:P,title:"Mixed challenge",kind:"mixed",prizeEligible:true,questionCount:1,duration_seconds:900,attempt:null,result:null}
const subject={...mixed,id:S,title:"GST practice",kind:"subject",prizeEligible:false}
const questions=[{position:1,prompt:"Synthetic test question",options:["A","B","C","D"]}]
const base={round,attempt:null,serverNow:now}
test("legacy status remains compatible; new tracks use official mixed by default",()=>{
 assert.ok(readStatus(base))
 const v=readStatus({...base,tracks:[subject,mixed]})
 assert.equal(trackFor(v).id,P)
 assert.equal(trackFor(v,S).id,S)
 assert.equal(trackFor(v,"unknown"),undefined)
 assert.deepEqual(trackArgs(),{})
 assert.deepEqual(trackArgs(S),{trackId:S})
})
test("malformed tracks or subject prize claims fail closed",()=>{
 assert.equal(readStatus({...base,tracks:[{...subject,prizeEligible:true}]}),null)
 assert.equal(readStatus({...base,tracks:[mixed,mixed]}),null)
 assert.equal(readStatus({...base,tracks:[{...mixed,questionCount:0}]}),null)
 assert.equal(readStatus({...base,tracks:[{...mixed,result:{score:2,total:1}}]}),null)
})
test("track attempts require their matching stable server snapshot and answers",()=>{
 const raw={attemptId:A,deadline:end,serverNow:now,questions}
 assert.ok(readAttempt(raw))
 assert.equal(readAttempt(raw,S),null)
 assert.equal(readAttempt({...raw,trackId:P,answers:{}},S),null)
 assert.equal(readAttempt({...raw,trackId:S},S),null)
 const v=readAttempt({...raw,trackId:S,answers:{"1":2,"99":4}},S)
 assert.deepEqual(safeAnswers(v.questions,v.answers),{1:2})
 assert.deepEqual(safeAnswers(v.questions,{1:9}),{})
 assert.equal(readAttempt({...raw,questions:[questions[0],questions[0]]}),null)
})
test("capture protection applies only to a visible, in-progress loaded attempt",()=>{
 const attempt={attemptId:A,deadline:end,questions,serverNow:now}
 assert.equal(activeChallenge(true,attempt,false,false),true)
 assert.equal(activeChallenge(false,attempt,false,false),false)
 assert.equal(activeChallenge(true,null,false,false),false)
 assert.equal(activeChallenge(true,attempt,true,false),false)
 assert.equal(activeChallenge(true,attempt,false,true),false)
})
test("native challenge protection is acquired before start and blocked before render",()=>{
 const fs=require("node:fs"),path=require("node:path")
 const get=p=>fs.readFileSync(path.join(__dirname,p),"utf8")
 const view=get("../src/cbt/weekly-pilot.tsx")
 const hook=get("../src/cbt/challenge-capture.ts")
 const module=get("../android/app/src/main/java/com/tobixtech/unibix/test/ChallengeCapturePackage.kt")
 const app=get("../android/app/src/main/java/com/tobixtech/unibix/test/MainApplication.kt")
 const gateway=get("../src/official/gateway.ts")
 assert.ok(view.indexOf('if(!await capture.protect())')<view.indexOf('gateway.weeklyCbt("start",dispatchTrack)'))
 assert.match(view,/key=\{capture.android&&capture.ready\?"challenge-protected":"challenge-normal"\}/)
 assert.match(view,/:!capture\.ready\?/)
 assert.match(view,/if\(!protectedAttempt&&!busy\)capture.release\(\)/)
 assert.match(view,/if\(attempt.trackId\)\{queueAnswers\(attempt,next\);return\}/)
 assert.match(view,/gateway.weeklyCbt\("save",/)
 assert.match(view,/gateway.weeklyCbt\("signal",/)
 assert.match(view,/disabled=\{busy\|\|capture.android&&capture.ready\}/)
 assert.match(hook,/state==="active"&&wanted.current/)
 assert.match(hook,/alive.current=false;listener.remove\(\);release\(\)/)
 assert.match(module,/private val owners = mutableSetOf<String>\(\)/)
 assert.match(module,/if \(flagAddedByModule\) protectedWindow\?\.clearFlags/)
 assert.match(module,/if \(owners.isEmpty\(\)\) clearOwnedWindow\(\)/)
 assert.match(module,/override fun onHostPause\(\) \{\}/)
 assert.match(app,/add\(ChallengeCapturePackage\(\)\)/)
 assert.match(gateway,/"leaderboard"\|"save"\|"signal"/)
})
