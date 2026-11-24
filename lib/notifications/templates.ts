import "server-only"
type Payload=Record<string,unknown>
const escapeHtml=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c))
const site="https://tobixfuoye.com.ng"
export type EventType="cbt_result"|"cbt_revision"|"community_post"|"accommodation_update"|"occupant_message"|"campaign_broadcast"|"account_security"
export const optionalEvents=new Set<EventType>(["cbt_result","cbt_revision","community_post","accommodation_update","campaign_broadcast"])
export function renderNotification(type:EventType,payload:Payload){
 const name=escapeHtml(payload.name||"Student")
 const title=escapeHtml(payload.title||"Your TobixFuoye update")
 const details=escapeHtml(payload.message||"There's an update waiting for you.")
 const url=typeof payload.url==="string"&&payload.url.startsWith(site+"/")?payload.url:site
 const unsub=typeof payload.unsubscribeUrl==="string"&&payload.unsubscribeUrl.startsWith(site+"/api/email/unsubscribe?token=")?`<p><a href="${escapeHtml(payload.unsubscribeUrl)}" style="color:#67e8f9">Unsubscribe from optional emails</a></p>`:""
 const eyebrow=type.startsWith("cbt_")?"TOBIXFUOYE · LEARNING":type==="account_security"?"TOBIXFUOYE · SECURITY":"TOBIXFUOYE · UPDATES"
 const html=`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#07111f;color:#e2e8f0;font:15px/1.6 Arial,sans-serif"><table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;padding:25px 12px;background:#07111f"><tr><td align="center"><table role="presentation" style="width:100%;max-width:560px;background:#0f1b2e;border:1px solid #155e75;border-radius:16px"><tr><td style="padding:25px;border-bottom:1px solid #164e63"><strong style="color:#67e8f9;letter-spacing:.06em">${eyebrow}</strong></td></tr><tr><td style="padding:28px"><p>Hi ${name} 👋</p><h1 style="font-size:24px;color:white;line-height:1.3">${title}</h1><p>${details}</p><a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 18px;border-radius:9px;background:#22d3ee;color:#082f49;font-weight:bold;text-decoration:none">Open TobixFuoye</a></td></tr><tr><td style="border-top:1px solid #334155;padding:18px;color:#94a3b8;font-size:12px">Sent by TobixFuoye. <a href="${site}/notification-preferences" style="color:#67e8f9">Manage email preferences</a>. ${unsub}</td></tr></table></td></tr></table></body></html>`
 return html
}
