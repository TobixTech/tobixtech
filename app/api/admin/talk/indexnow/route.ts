import { NextResponse } from "next/server"
import { verifyAdminSession } from "@/lib/admin-auth"
import { pingIndexNow } from "@/lib/indexnow"
const pattern=/^[a-z0-9][a-z0-9-]{0,119}$/
export async function POST(req:Request){
 const origin=req.headers.get("origin")
 if(req.headers.get("sec-fetch-site")==="cross-site"||(origin&&origin!==new URL(req.url).origin))return NextResponse.json({error:"Forbidden"},{status:403})
 if(!(await verifyAdminSession()).valid)return NextResponse.json({error:"Forbidden"},{status:403})
 const body:unknown=await req.json().catch(()=>null)
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Invalid request"},{status:400})
 const {slug,slugs}=body as Record<string,unknown>
 const list=[...new Set([slug,...(Array.isArray(slugs)?slugs.slice(0,49):[])])].filter((s):s is string=>typeof s==="string"&&pattern.test(s))
 if(!list.length)return NextResponse.json({error:"No valid slugs provided"},{status:400})
 const urls=["/talk",...list.map(s=>"/talk/"+s)]
 void pingIndexNow(urls)
 return NextResponse.json({ok:true,pinged:urls.length})
}
