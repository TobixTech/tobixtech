import type {createServiceClient} from "@/lib/supabase/service"

export async function saveChanges(db: ReturnType<typeof createServiceClient>, profile:string, exam:string, attempt:string, changes:unknown){
  const invalid={status:400,code:"INVALID"} as const
  if(!changes||typeof changes!=="object"||Array.isArray(changes))return invalid
  const entries=Object.entries(changes)
  if(!entries.length||entries.length>500||entries.some(([id,value])=>
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)||
    (value!==null && (typeof value!=="string"||!/^[abcd]$/.test(value)))))return invalid
  const {data,error}=await db.rpc("cbt_save_changes",{p_profile:profile,p_exam:exam,p_attempt:attempt,p_changes:changes})
  if(error||!data)return {status:503,code:"UNAVAILABLE"} as const
  if(data.code)return {status:data.code==="MISSING"?404:data.code==="INVALID"?400:409,code:String(data.code)} as const
  return {status:200,state:data} as const
}
