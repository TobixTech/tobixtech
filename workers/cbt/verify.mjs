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

// Run from a trusted release controller after cbt_release. No question rows leave the DB.
export async function reconcile(db,receipt,request=fetch){
  const {data:job,error}=await db.from('cbt_jobs').select('id,receipt,status')
    .eq('exam',receipt.exam).eq('resource',receipt.resource).eq('status','approved').single()
  if(error||!job||job.receipt.digest!==receipt.digest||job.receipt.day!==receipt.day||
     job.receipt.lane!==receipt.lane)throw Error('Receipt unavailable')
  const pinned=job.receipt
  const [exam,resource,count]=await Promise.all([
    db.from('practice_exams').select('published,is_frozen,course_code,total_questions').eq('id',pinned.exam).single(),
    db.from('student_resources').select('is_published,resource_url').eq('id',pinned.resource).single(),
    db.from('practice_questions').select('id',{count:'exact',head:true}).eq('exam_id',pinned.exam)
  ])
  if(exam.error||resource.error||count.error||count.count!==100||!exam.data?.published||
    exam.data.is_frozen!==pinned.frozen||exam.data.course_code!==pinned.code||
    exam.data.total_questions!==100||!resource.data?.is_published||
    resource.data.resource_url!=='https://tobixfuoye.com.ng'+pinned.route)throw Error('Database mismatch')
  if(!await verifyLive(pinned,request))throw Error('Public links unavailable')
  const result=await db.from('cbt_jobs').update({status:'live',issue:null}).eq('id',job.id).eq('status','approved').select('id').single()
  if(result.error||!result.data)throw Error('Reconciliation conflict')
  return {exam:pinned.exam,resource:pinned.resource,questions:100,frozen:pinned.frozen,offlineVerified:false}
}
