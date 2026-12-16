// Server/operator only. Accept a key-free staging receipt.
export async function verifyLive(receipt,request=fetch){
  const {exam,route}=receipt
  if(!/^[a-f0-9-]{36}$/.test(exam)||!/^\/study-resources\/guides\/[a-z0-9-]+$/.test(route))return false
  const examPath='/exam-practice/exams/'+exam
  const load=async path=>{
    const r=await request('https://tobixfuoye.com.ng'+path,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)})
    if(r.status!==200||!r.headers.get('content-type')?.includes('text/html'))return ''
    return (await r.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'')
  }
  const [guide,page]=await Promise.all([load(route),load(examPath)])
  const linked=page.includes('href="'+route+'?exam='+exam+'"')
  if(!guide.includes('href="'+examPath+'"')||(!linked&&!page.includes('href="'+route+'"')))return false
  if(linked&&!(await load(route+'?exam='+exam)).includes('href="'+examPath+'"'))return false
  return receipt.frozen===true?!page.includes('Start CBT'):receipt.frozen===false&&page.includes('Start CBT')
}
