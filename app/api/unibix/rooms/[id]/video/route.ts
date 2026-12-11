import { launchEnabled } from "@/lib/unibix/launch-controls"
import { createServiceClient } from "@/lib/supabase/service"
import { roomVideo } from "@/lib/unibix/campus"

export const runtime="nodejs"
export const dynamic="force-dynamic"
const safe=(value:string)=>value.replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]!))
const configuredEndpoints=()=>{
  const values=[
    process.env.R2_ENDPOINT || (process.env.R2_ACCOUNT_ID ? `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com` : ""),
    process.env.B2_ENDPOINT,
  ]
  return values.flatMap(value=>{
    try{
      const u=new URL(value??"")
      return u.protocol==="https:"&&/^(?:[a-z0-9-]+\.)+(cloudflarestorage\.com|backblazeb2\.com)$/i.test(u.hostname)&&!u.port?[u.origin]:[]
    }catch{return []}
  })
}
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
  const inline=new URL(request.url).searchParams.get("inline")==="1"
  const {id}=await params
  let entry:Awaited<ReturnType<typeof roomVideo>>=null
  try{const db=createServiceClient(); if(await launchEnabled("accommodations",db)) entry=await roomVideo(db,id)}catch{/* Default to a generic unavailable screen. */}
  const title=entry?safe(entry.name)+" · Video tour":"Video unavailable"
  const media=entry?.embed?
    `<iframe src="${safe(entry.embed)}" title="${title}" referrerpolicy="strict-origin-when-cross-origin" allow="${inline?"encrypted-media":"encrypted-media; picture-in-picture; fullscreen"}"${inline?"":" allowfullscreen"} sandbox="allow-scripts allow-same-origin allow-presentation"></iframe>`:
    entry?.url?`<video src="${safe(entry.url)}" controls playsinline preload="metadata">Your device doesn’t support this video.</video>`:
    "<p>This listing or its video is no longer available.</p>"
  const html=inline?
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>html,body,main{width:100%;height:100%;margin:0;background:#03070a;color:#f4f9fb;color-scheme:dark}video,iframe{display:block;width:100%;height:100%;border:0;object-fit:contain}p{font:1rem system-ui,sans-serif;text-align:center;margin:0;padding:1em}</style></head><body><main>${media}</main></body></html>`:
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>html{color-scheme:dark;font:1rem system-ui,sans-serif;background:#08151d;color:#f4f9fb}body{margin:auto;padding:20px;max-width:680px}h1{font-size:1.45rem;margin:18px 0}p{color:#a3b6c0}video,iframe{width:100%;aspect-ratio:16/9;border:0;border-radius:16px;background:#03070a}a{color:#47ebf0}</style></head><body><main><p>TOBIXFUOYE · ROOMS</p><h1>${title}</h1>${media}<p><a href="/accommodation">Browse accommodation on TobixFuoye</a></p></main></body></html>`
  return new Response(html,{status:entry?200:404,headers:{
    "Content-Type":"text/html; charset=utf-8",
    "Cache-Control":"private, no-store",
    "Content-Security-Policy":`default-src 'none'; style-src 'unsafe-inline'; media-src 'self' ${configuredEndpoints().join(" ")}; frame-src https://www.youtube-nocookie.com https://player.vimeo.com; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`,
    "Referrer-Policy":"strict-origin-when-cross-origin",
    "X-Content-Type-Options":"nosniff",
  }})
}
