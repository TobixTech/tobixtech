// npx wrangler tail tobixfuoye-cloudflare --format json | node scripts/worker-route-metrics.mjs
// Aggregate only. Never print the trace, identifiers, URLs, headers or log messages.
import {createInterface} from "node:readline"
const rows=new Map()
function route(path,method){
  if(/^\/api\/exam-practice\/[^/]+\/attempt$/.test(path))return method==="PUT"?"cbt-save":method==="PATCH"?"cbt-submit":"cbt-start"
  if(/^\/api\/exam-practice\/[^/]+\/attempt\/resume$/.test(path))return "cbt-resume"
  if(path==="/api/unibix/v1")return "mobile-api"
  if(path==="/api/unibix/reader")return "public-guides"
  if(["/exam-practice","/api/exam-practice"].includes(path))return "catalog"
  if(path.startsWith("/admin/"))return "admin"
  return "other"
}
function record(trace){
  const req=trace.event?.request
  if(!req?.url)return
  const key=route(new URL(req.url).pathname,req.method)
  const row=rows.get(key)??{requests:0,resourceErrors:0,serverErrors:0,cpuSamples:0,totalCpuMs:0,maxCpuMs:null}
  row.requests++
  if(trace.outcome==="exceededResources"||trace.outcome==="exceededCpu")row.resourceErrors++
  if(trace.event?.response?.status>=500)row.serverErrors++
  if(Number.isFinite(trace.cpuTime)){
    row.cpuSamples++
    row.totalCpuMs+=trace.cpuTime
    row.maxCpuMs=Math.max(row.maxCpuMs??0,trace.cpuTime)
  }
  rows.set(key,row)
}
function report(){
  for(const [route,row] of rows)console.log(JSON.stringify({route,...row}))
  rows.clear()
}
const timer=setInterval(report,60000)
let buffer=""
for await(const line of createInterface({input:process.stdin})){
  if(!buffer&&!line.trimStart().startsWith("{"))continue
  buffer+=line
  if(buffer.length>1048576){buffer="";continue}
  if(!line.trimEnd().endsWith("}"))continue
  try{const item=JSON.parse(buffer);buffer="";record(item)}catch{/* wait for multiline JSON */}
}
clearInterval(timer)
report()
