const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
const install = /^[a-f0-9]{16}$/
const credential = /^UniBix-Notification ([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})\.([a-f0-9]{64})$/
const isObject = o => o !== null && typeof o==="object" && !Array.isArray(o)
const keys = (o,names) => Object.keys(o).length===names.length && names.every(name=>Object.hasOwn(o,name))
export const isNotificationProvisionAction = a => a==="ai-reply-notification-provision"
export function parseNotificationCredential(header) {
  const m=typeof header==="string"?credential.exec(header):null
  return m?{deviceId:m[1],secret:m[2]}:null
}
export function parseNotificationProvision(input) {
  if(!isObject(input)||!keys(input,["action","installationId","protocol","preview","quickReply","revision"])
     ||!isNotificationProvisionAction(input.action)||input.protocol!==2||typeof input.installationId!=="string"||!install.test(input.installationId)
     ||typeof input.preview!=="boolean"||typeof input.quickReply!=="boolean"||(!input.preview&&input.quickReply)
     ||!Number.isInteger(input.revision)||input.revision<1||input.revision>2147483647)return null
  return {installationId:input.installationId,preview:input.preview,quickReply:input.quickReply,revision:input.revision}
}
export function parseNotificationAccess(input,parseAiReply) {
  if(!isObject(input)||typeof input.requestId!=="string"||!uuid.test(input.requestId)
      ||typeof input.installationId!=="string"||!install.test(input.installationId))return null
  const {action,requestId,installationId}=input
  if(action==="preview" && keys(input,["action","requestId","installationId"]))return {action,requestId,installationId}
  if(action!=="quick-reply"||!keys(input,["action","requestId","installationId","parentRequestId","message"])
     ||typeof input.parentRequestId!=="string"||!uuid.test(input.parentRequestId)||input.parentRequestId===requestId)return null
  const child=parseAiReply({action:"ai-reply-start",requestId,installationId,message:input.message,history:[]})
  if(!child)return null
  return {action,requestId,installationId,parentRequestId:input.parentRequestId,message:child.messages[0].content}
}
