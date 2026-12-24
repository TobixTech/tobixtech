// Publish each answer immediately instead of making the dashboard wait for its
// slowest network request. A failed source leaves its previous rows untouched.
type FeedPatch<E,N>={exams?:E[];news?:N[];failed:boolean}
export async function loadHomeFeed<E,N>(
 exams:()=>Promise<E[]>|undefined,
 news:()=>Promise<N[]>|undefined,
 signal:AbortSignal,
 publish:(patch:FeedPatch<E,N>)=>void
):Promise<boolean>{
 let failed=false
 await Promise.all([
  Promise.resolve().then(exams).then(
   value=>{if(!signal.aborted)publish({exams:value??[],failed})},
   ()=>{failed=true;if(!signal.aborted)publish({failed})}
  ),
  Promise.resolve().then(news).then(
   value=>{if(!signal.aborted)publish({news:value??[],failed})},
   ()=>{failed=true;if(!signal.aborted)publish({failed})}
  )
 ])
 return !signal.aborted&&!failed
}
