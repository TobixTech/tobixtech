/** Browser upload helper. Files go directly to R2/B2; no 100 MB request
 * passes through Vercel's serverless request body limit.
 * The API never exposes permanent credentials.
 */
export type UploadPurpose = "hostel"|"profile"|"study"|"advert"|"general"
export type MediaUploadResult = {url:string;id:string;name:string;size:number;type:string;backupPending:boolean}
type Pending={id:string;uploadToken:string;uploads:{provider:"r2"|"b2";url:string}[]}
async function jsonResponse(response:Response) {
 const payload=await response.json().catch(()=>({}))
 if(!response.ok)throw new Error(typeof payload.error==="string"?payload.error:"Upload could not be completed")
 return payload
}
export async function uploadToMediaStorage(file:File,purpose:UploadPurpose,partnerToken?:string):Promise<MediaUploadResult> {
 const pending=await jsonResponse(await fetch("/api/media/prepare",{
  method:"POST",headers:{"Content-Type":"application/json"},
  body:JSON.stringify({purpose,fileName:file.name,contentType:file.type,size:file.size,partnerToken})
 })) as Pending
 const results=await Promise.allSettled(pending.uploads.map(async({provider,url})=>{
   // Retry a transient network error once. URL is valid for five minutes.
   let lastError:unknown=null
   for(let attempt=0;attempt<2;attempt++){
     try{
       const response=await fetch(url,{method:"PUT",headers:{"Content-Type":file.type},body:file})
       if(response.ok)return provider
       if(response.status>=400&&response.status<500)throw new Error(`${provider} rejected upload (${response.status}). Check CORS and signed credentials.`)
       lastError=new Error(`${provider} returned HTTP ${response.status}`)
     }catch(error){
       lastError=error
       if(error instanceof Error && error.message.includes("Check CORS"))break
     }
   }
   throw lastError instanceof Error?lastError:new Error(`${provider} upload failed`)
 }))
 if(!results.some(result=>result.status==="fulfilled"))
  throw new Error("Both storage providers could not accept your file. Please retry.")
 const verified=await jsonResponse(await fetch("/api/media/complete",{
  method:"POST",headers:{"Content-Type":"application/json"},
  body:JSON.stringify({id:pending.id,uploadToken:pending.uploadToken})
 })) as {url:string;r2:boolean;b2:boolean;backupPending:boolean}
 return {id:pending.id,url:verified.url,name:file.name,size:file.size,type:file.type,backupPending:verified.backupPending}
}
export async function uploadMediaFiles(files:File[],purpose:UploadPurpose,partnerToken?:string):Promise<MediaUploadResult[]>{
 const saved:MediaUploadResult[]=[]
 for(const file of files) saved.push(await uploadToMediaStorage(file,purpose,partnerToken))
 return saved
}
