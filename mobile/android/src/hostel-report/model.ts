export const reportReasons=[
  {key:"misleading",label:"Misleading or outdated listing"},
  {key:"unsafe",label:"Safety or condition concern"},
  {key:"payment",label:"Suspicious payment request"},
  {key:"conduct",label:"Inappropriate conduct"},
  {key:"other",label:"Something else"},
] as const
export type HostelReportReason=typeof reportReasons[number]["key"]
export type HostelReportAction="hostel-report-submit"
export type HostelReportRequest=(action:HostelReportAction,args?:Record<string,unknown>,signal?:AbortSignal)=>Promise<unknown>
const uuid=/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i
export function reportDetails(text:string):string|null{
  const value=text.trim()
  return value.length>=12&&value.length<=800&&!/[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/.test(value)?value:null
}
export function reportTicket(value:unknown):string|null{
  if(!value||typeof value!=="object")return null
  const out=value as {ok?:unknown;ticket?:unknown}
  return out.ok===true&&typeof out.ticket==="string"&&uuid.test(out.ticket)?out.ticket:null
}
