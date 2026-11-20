/** Shared path validation for admin controls and edge routing. */
export type MaintenanceRule = {
  path:string
  enabled:boolean
  include_children:boolean
  title:string
  message:string
  updated_at?:string
}

export const DEFAULT_MAINTENANCE_TITLE = "We are working on this page"
export const DEFAULT_MAINTENANCE_MESSAGE = "We are making improvements. This page will be back shortly."

export function normalizeMaintenancePath(value:string):string|null {
  const raw=value.trim()
  if(raw==="*")return "*"
  if(!raw.startsWith("/") || raw.includes("?") || raw.includes("#") || raw.includes("//"))return null
  const clean=raw.length>1?raw.replace(/\/+$/,""):raw
  if(clean.length>180||!/^\/[a-zA-Z0-9/_-]*$/.test(clean))return null
  if(/^\/(?:admin|api|auth|maintenance)(?:\/|$)/i.test(clean))return null
  return clean
}

export function selectMaintenanceRule(pathname:string, rules:MaintenanceRule[]):MaintenanceRule|null {
 const normalized=pathname.length>1?pathname.replace(/\/+$/,""):pathname
 const matches=rules.filter(rule=>rule.enabled && (rule.path==="*" ||
   normalized===rule.path || (rule.include_children && normalized.startsWith(rule.path+"/"))))
 matches.sort((a,b)=>{
   const specificity=(rule:MaintenanceRule)=>rule.path==="*"?-1:rule.path.length
   return specificity(b)-specificity(a)
 })
 return matches[0]??null
}
