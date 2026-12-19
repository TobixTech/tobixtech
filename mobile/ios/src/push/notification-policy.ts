export const aiReplyAlertsEnabled=process.env.EXPO_PUBLIC_UNIBIX_AI_REPLY_ALERTS==="1"
export const replyChannelId="unibix-tobix-ai-replies"
export const launchReplyDisclosureKey="push:android:launch-reply-disclosure:v1"
export const replyDisclosure="TobixAI can notify you when a reply is ready after you leave the app. Background requests and replies are temporarily stored on the server and expire after 24 hours. The alert does not show your chat text."
export function replyConsentKey(email:string){return "ai-reply-opt:fuoye:"+email.trim().toLowerCase()}
export function sharedReplyConsent(options:{enabled:boolean;explicitEnable:boolean;saved:boolean;launchAccepted:boolean;launchDisclosureAccepted:boolean;pendingOptOut:boolean}){
 if(!options.enabled)return false
 if(options.explicitEnable)return true
 if(options.pendingOptOut)return false
 return options.saved||options.launchAccepted&&options.launchDisclosureAccepted
}

let chatVisible=false
export function setTobixAiChatVisible(value:boolean){chatVisible=value}
export function aiReplyPresence(appState:string|null|undefined,viewingChat:boolean){
 return appState==="active"&&viewingChat?"foreground":"background"
}
export function shouldPresentPush(route:unknown,appState:string|null|undefined,viewingChat=chatVisible){
 if(route==="word-of-the-day")return appState!=="active"
 return route!=="tobix-ai"||aiReplyPresence(appState,viewingChat)==="background"
}
