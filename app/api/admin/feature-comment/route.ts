import { NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { verifyAdminSession } from "@/lib/admin-auth"
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
export async function POST(req:NextRequest){
 const origin=req.headers.get("origin")
 if(req.headers.get("sec-fetch-site")==="cross-site"||(origin&&origin!==new URL(req.url).origin))return NextResponse.json({error:"Forbidden"},{status:403})
 if(!(await verifyAdminSession()).valid)return NextResponse.json({error:"Unauthorized"},{status:401})
 const body:unknown=await req.json().catch(()=>null)
 if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Invalid request"},{status:400})
 const {commentId,featured=true}=body as Record<string,unknown>
 if(typeof commentId!=="string"||!uuid.test(commentId)||typeof featured!=="boolean")return NextResponse.json({error:"Invalid comment or featured status"},{status:400})
 const db=createServiceClient()
 const {data,error}=await db.from("talk_comments").update({is_featured:featured,featured_at:featured?new Date().toISOString():null}).eq("id",commentId).select("id").maybeSingle()
 if(error)return NextResponse.json({error:"Could not change featured status"},{status:503})
 if(!data)return NextResponse.json({error:"Comment not found"},{status:404})
 return NextResponse.json({success:true,featured})
}
