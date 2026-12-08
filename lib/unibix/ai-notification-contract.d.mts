type Access = {requestId:string;installationId:string} & ({action:"preview"}|{action:"quick-reply";parentRequestId:string;message:string})
export function isNotificationProvisionAction(value:unknown): value is "ai-reply-notification-provision"
export function parseNotificationCredential(value:unknown): {deviceId:string;secret:string}|null
export function parseNotificationProvision(value:unknown): {installationId:string;preview:boolean;quickReply:boolean;revision:number}|null
export function parseNotificationAccess(value:unknown,parse:(input:unknown)=>unknown): Access|null
