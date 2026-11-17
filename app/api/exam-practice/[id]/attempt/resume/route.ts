import { NextResponse } from "next/server"
import { readClassicAttemptState } from "../route"

type RouteContext={params:Promise<{id:string}>}
export async function POST(request:Request,context:RouteContext){
  let body:{deviceId?:unknown;email?:unknown;attemptId?:unknown}
  try{body=await request.json()}
  catch{return NextResponse.json({error:"Invalid resume request"},{status:400})}
  const deviceId=typeof body.deviceId==="string"?body.deviceId.trim().slice(0,160):""
  const email=typeof body.email==="string"?body.email.trim().toLowerCase().slice(0,254):""
  const attemptId=typeof body.attemptId==="string"?body.attemptId:""
  const {id:examId}=await context.params
  return readClassicAttemptState(examId,deviceId,email,attemptId)
}
