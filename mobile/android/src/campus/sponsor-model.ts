export type CampusSponsor = { title:string; sponsor:string; subtitle:string; cta:string; href?:string }
const clean=(v:unknown,n:number)=>typeof v==="string"?v.replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,n):""
export function parseCampusSponsor(value:unknown):CampusSponsor|undefined{
 if(!value||typeof value!=="object")return
 const v=value as {kind?:unknown;slot?:unknown;campaign?:Record<string,unknown>},ad=v.campaign
 if(v.kind!=="campaign"||v.slot!=="home_inline"||!ad||typeof ad!=="object"||!["house","direct"].includes(String(ad.advertiser_kind)))return
 const title=clean(ad.title,100)
 if(!title)return
 const raw=typeof ad.cta_link==="string"?ad.cta_link.trim():""
 let href:string|undefined
 if(raw&&!/[\u0000-\u0020\u007f\\]/.test(raw)&&!raw.startsWith("//")&&raw.length<2049){
  try{const u=new URL(raw,"https://tobixfuoye.com.ng/");if(u.protocol==="https:"&&!u.username&&!u.password&&!u.port)href=u.href}catch{}
 }
 return {title,sponsor:clean(ad.advertiser_name,55)||"TobixFuoye",subtitle:clean(ad.subtitle,200),cta:clean(ad.cta_text,45)||"Learn more",href}
}
