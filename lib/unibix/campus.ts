import "server-only"
import type { createServiceClient } from "@/lib/supabase/service"
type DB=ReturnType<typeof createServiceClient>
const text=(x:unknown,n:number)=>String(x??"").replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,"").replace(/<\/?(?:p|br|li|div)\b[^>]*>/gi,"\n")
    .replace(/<[^>]*>/g,"").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").trim().slice(0,n)
export async function campus(db:DB,section:"news"|"talk"|"housing",id?:string){
  if(section==="housing"){
    let q=db.from("accommodations").select("id,name,type,location,min_price,max_price,description")
      .eq("is_available",true).order("created_at",{ascending:false}).limit(id?1:40)
    if(id)q=q.eq("id",id)
    const {data,error}=await q
    if(error)throw error
    const values=(data??[]).map(x=>{
      const price=Number(x.min_price)>0?"₦"+Number(x.min_price).toLocaleString("en-NG")+" and up":""
      const summary=[text(x.location,200),price].filter(Boolean).join(" · ")||"See full listing on TobixFuoye."
      return {id:x.id,title:text(x.name,220)||"Campus accommodation",summary,label:text(x.type,100),
        ...(id?{body:text(x.description,29000)||summary}:{})}
    })
    return id?values[0]??null:values
  }
  let q=db.from("talk_posts").select("id,title,body,category").eq("is_published",true)
    .order("created_at",{ascending:false}).limit(id?1:40)
  if(section==="news")q=q.in("category",["admission","admissions","campus"])
  if(id)q=q.eq("id",id)
  const {data,error}=await q
  if(error)throw error
  const values=(data??[]).map(x=>({id:x.id,title:text(x.title,245)||"Campus update",label:text(x.category,100),
    summary:text(x.body,260)||"Read the campus post.",...(id?{body:text(x.body,29000)||"See this post on TobixFuoye."}:{})}))
  return id?values[0]??null:values
}
