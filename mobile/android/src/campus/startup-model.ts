import type { CampusTab } from "./navigation"

export type StartupPhase="loading"|"offline"|"reconnecting"
export function startupPhase(restoring:boolean,failed:boolean,dismissed:boolean,offline:boolean):StartupPhase|null{
 if(restoring)return "loading"
 if(failed&&!dismissed)return offline?"offline":"reconnecting"
 return null
}
export function startupTabs(phase:StartupPhase,hasCbt:boolean,hasGuides:boolean):CampusTab[]{
 if(phase==="loading")return ["home"]
 return ["home",...(hasCbt?["cbt" as const]:[]),...(hasGuides?["study" as const]:[]),"profile"]
}
export function canOpenSavedCbt(account:string|null,savedAccount:string|null):boolean{
 return !!account&&account===savedAccount
}
