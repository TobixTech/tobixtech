// Shared web and UniBix PWA limit notice. Only open after a confirmed server restriction.
// Native dialog keeps the background inert, traps focus and supports Escape on mobile/desktop.
/** @typedef {"cbt"|"ai"|"study"} LimitKind */
/** @param {number} status @param {unknown} body @param {"cbt"|"ai"} kind */
export function isLimitResponse(status,body,kind){
 return status===429&&body!==null&&typeof body==="object"&&"code" in body&&
  body.code===(kind==="cbt"?"DAILY_LIMIT":"DAILY_AI_LIMIT")
}
/** @param {LimitKind} kind @param {unknown} plan @param {boolean} signedOut @param {number} [previewCount] */
export function limitCopy(kind,plan,signedOut=false,previewCount){
 const a=plan&&typeof plan==="object"?/** @type {Record<string,unknown>} */(plan):{}
 const level=a.level
 const known=["Basic","Plus","Trial","Preview"].includes(String(level))
 const upgrade=a.upgrade&&typeof a.upgrade==="object"?/** @type {Record<string,unknown>} */(a.upgrade):{}
 const refreshed=kind==="study"&&known&&(a.chapters===null||
   (typeof previewCount==="number"&&typeof a.chapters==="number"&&a.chapters>previewCount))
 const eligible=!refreshed&&known&&level==="Basic"&&a.sales===true&&upgrade[kind]===true&&
  (kind==="study"||(kind==="cbt"&&a.sets===0)||(kind==="ai"&&a.ai===0))
 const daily=kind!=="study"
 return {
  title:kind==="cbt"?"Daily CBT limit reached":kind==="ai"?"Daily AI credits used":"End of online preview",
  detail:kind==="cbt"?"You can still resume an existing attempt or review your results.":kind==="ai"?"Your existing conversation stays here. You can ask another question when credits reset.":"You can keep reading the available chapters. Full offline study packs remain free in the Android app.",
  note:refreshed?"Your access now allows more chapters. Refresh the guide to continue.":daily?"Daily allowances reset at midnight WAT.":"Your online chapter access depends on your plan.",
  badge:known?String(level):signedOut?"Guest":"UniBix",
  action:refreshed?"Refresh guide":eligible?"Upgrade to UniBix Plus":signedOut?"Sign in to view plans":null,
  href:eligible||signedOut?"/plus":null,
  refreshed
 }
}
const STYLE_ID="unibix-limit-notice-style"
function ensureStyle(){
 if(document.getElementById(STYLE_ID))return
 const style=document.createElement("style")
 style.id=STYLE_ID
 style.textContent=`
 #unibix-limit-notice{position:fixed;inset:0;margin:auto;box-sizing:border-box;width:min(calc(100% - 32px),390px);max-height:calc(100dvh - 32px);overflow:auto;overscroll-behavior:contain;padding:25px;border:1px solid #3b7881;border-radius:25px;background:linear-gradient(145deg,#143542,#0b202e 66%);color:#effbff;box-shadow:0 28px 90px #0009;font-family:system-ui,sans-serif;text-align:left}
 #unibix-limit-notice::backdrop{background:#020d17bb;backdrop-filter:blur(4px)}
 #unibix-limit-notice .ul-mark{display:grid;place-items:center;width:48px;height:48px;border-radius:16px;background:#65e8ec20;color:#93f7f2;font-size:27px;margin:0 0 17px}
 #unibix-limit-notice .ul-badge{text-transform:uppercase;font-size:11px;font-weight:750;letter-spacing:1.8px;color:#92ecec;margin:0 0 7px}
 #unibix-limit-notice h2{font-size:24px;line-height:1.15;letter-spacing:-.6px;font-weight:780;margin:0 0 11px;color:#f5fcff}
 #unibix-limit-notice p{font-size:14px;line-height:1.55;color:#b9d0d8;margin:0 0 12px}
 #unibix-limit-notice .ul-note{padding:12px;border:1px solid #47747b66;background:#071a2588;border-radius:12px;font-size:13px;margin:18px 0 14px}
 #unibix-limit-notice form{display:grid;gap:9px;margin:0}
 #unibix-limit-notice a,#unibix-limit-notice button{box-sizing:border-box;display:flex;align-items:center;justify-content:center;min-height:46px;padding:9px 12px;border-radius:13px;font-size:14px;font-weight:750;text-decoration:none;line-height:1.3;cursor:pointer}
 #unibix-limit-notice a{background:#66dde5;color:#06212a;border:1px solid #66dde5}
 #unibix-limit-notice button{color:#dceef2;background:transparent;border:1px solid #63818b80;margin:0;width:100%}
 #unibix-limit-notice [hidden]{display:none!important}
 #unibix-limit-notice :focus-visible{outline:3px solid #fff;outline-offset:3px}
 @media(max-width:350px){#unibix-limit-notice{padding:19px;width:calc(100% - 24px)}}
 `
 document.head.append(style)
}
/**
 * @param {LimitKind} kind
 * @param {()=>boolean} [stillCurrent]
 * @param {number} [previewCount]
 * @returns {Promise<boolean>}
 */
export async function openLimitPrompt(kind,stillCurrent=()=>true,previewCount){
 if(typeof document==="undefined"||!stillCurrent()||document.getElementById("unibix-limit-notice"))return false
 const route=location.href
 const dialog=document.createElement("dialog")
 if(typeof dialog.showModal!=="function")return false
 ensureStyle()
 const focused=document.activeElement
 dialog.id="unibix-limit-notice"
 dialog.setAttribute("aria-labelledby","unibix-limit-title")
 dialog.setAttribute("aria-describedby","unibix-limit-detail unibix-limit-reset")
 // All markup below is static. Server account data is rendered as text only.
 dialog.innerHTML='<div class="ul-mark" aria-hidden="true">'+(kind==="study"?"▤":"◷")+'</div><p class="ul-badge"></p><h2 id="unibix-limit-title"></h2><p id="unibix-limit-detail"></p><p class="ul-note" id="unibix-limit-reset"></p><form method="dialog"><a hidden></a><button type="submit" autofocus>Not now</button></form>'
 const action=/** @type {HTMLAnchorElement} */(dialog.querySelector("a"))
 const fill=(/** @type {ReturnType<typeof limitCopy>} */ copy)=>{
  /** @type {HTMLElement} */(dialog.querySelector(".ul-badge")).textContent=copy.badge;
  /** @type {HTMLElement} */(dialog.querySelector("h2")).textContent=copy.title;
  /** @type {HTMLElement} */(dialog.querySelector("#unibix-limit-detail")).textContent=copy.detail;
  /** @type {HTMLElement} */(dialog.querySelector("#unibix-limit-reset")).textContent=copy.note;
  action.hidden=!copy.action
  action.textContent=copy.action||""
  action.onclick=copy.refreshed?event=>{event.preventDefault();location.reload()}:null
  if(copy.refreshed)action.href=route
  else if(copy.href)action.href=copy.href
  else action.removeAttribute("href")
 }
 fill(limitCopy(kind,null))
 const current=()=>dialog.open&&dialog.isConnected&&location.href===route&&stillCurrent()
 const closeIfNavigated=()=>{if(!current()&&dialog.open)dialog.close()}
 let monitor=0
 dialog.addEventListener("close",()=>{
  clearInterval(monitor)
  dialog.remove()
  if(location.href===route&&focused instanceof HTMLElement&&focused.isConnected)focused.focus({preventScroll:true})
 },{once:true})
 document.body.append(dialog)
 try{dialog.showModal()}catch{dialog.remove();return false}
 monitor=window.setInterval(closeIfNavigated,250)
 try{
  const response=await fetch("/api/plus",{method:"POST",headers:{"Content-Type":"application/json"},body:'{"op":"summary"}',cache:"no-store",signal:AbortSignal.timeout(6000)})
  if(response.ok){const plan=await response.json();if(current())fill(limitCopy(kind,plan,false,previewCount))}
  else if(response.status===401&&current())fill(limitCopy(kind,null,true))
 }catch{/* Unknown access may not be marketed as eligible for an upgrade. */}
 closeIfNavigated()
 return true
}
