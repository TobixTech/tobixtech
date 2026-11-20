export type StudyAttempt = {
  examId:string
  examTitle:string
  subject:string
  percentage:number|null
  submittedAt:string|null
  status:string
  available:boolean
}
export type StudyRecommendation = {
  examId:string
  title:string
  subject:string
  reason:string
  priority:number
  attempts:number
  averageScore:number
}

/**
 * Transparent recommendation ranking based on actual completed practice,
 * with stronger weight for weak performance, repeated difficulty, and recency.
 * Never invents courses or scores, and never accesses answer keys.
 */
export function recommendRevision(attempts:StudyAttempt[],limit=3):StudyRecommendation[] {
  const grouped=new Map<string,StudyAttempt[]>()
  for(const attempt of attempts) {
    if(attempt.status!=="submitted" || attempt.percentage===null || !attempt.available) continue
    if(!Number.isFinite(attempt.percentage)) continue
    const items=grouped.get(attempt.examId)??[]
    items.push(attempt);grouped.set(attempt.examId,items)
  }
  const now=Date.now()
  return [...grouped.entries()].map(([examId,history])=>{
    const scores=history.map(x=>Math.max(0,Math.min(100,Number(x.percentage))))
    const averageScore=scores.reduce((sum,x)=>sum+x,0)/scores.length
    const latest=[...history].sort((a,b)=>Date.parse(b.submittedAt??"")-Date.parse(a.submittedAt??""))[0]
    const recentDays=latest.submittedAt ? (now-Date.parse(latest.submittedAt))/86_400_000 : 365
    const recentWeight=Number.isFinite(recentDays)?Math.max(0,1-Math.max(0,recentDays)/30):0
    const belowPass=scores.filter(s=>s<60).length
    const priority=Math.round((100-averageScore)*0.75 + Math.min(15,belowPass*5) + recentWeight*10)
    const reason=averageScore<50?"Focus area: revisit fundamentals":averageScore<70?"Worth another practice round":"Keep your understanding fresh"
    return {examId,title:latest.examTitle,subject:latest.subject,reason,priority,
      attempts:history.length,averageScore:Math.round(averageScore)}
  }).sort((a,b)=>b.priority-a.priority || a.subject.localeCompare(b.subject)).slice(0,Math.max(0,limit))
}
