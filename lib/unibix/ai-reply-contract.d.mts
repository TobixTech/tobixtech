type Core = {requestId:string;installationId:string}
type Msg = {role:"user"|"assistant";content:string}
type Start = Core & {action:"ai-reply-start";messages:Msg[]}
type Presence = Core & {action:"ai-reply-presence";state:"foreground"|"background";revision:number}
type Read = Core & {action:"ai-reply-get"|"ai-reply-ack"}
export function parseAiReply(input:unknown): Start|Presence|Read|null
export function isAiReplyAction(input:unknown): input is (Start|Presence|Read)["action"]
