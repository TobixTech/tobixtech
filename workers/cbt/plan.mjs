// Pure planning. Inputs are verified, key-free catalogue records and measured coverage.
export function plan(courses,existing,rotation=0) {
  const used=new Set(existing.map(x=>x.scope))
  const result=[],missing=[]
  for(const [lane,n100,n200,upper] of [['0900',6,3,1],['0920',30,15,5]]){
    const prior=existing.filter(x=>x.lane===lane)
    const departments=new Set(prior.map(x=>x.department))
    for(let slot=1;slot<=n100+n200+upper;slot++){
      if(prior.some(x=>x.slot===slot))continue
      const levels=slot<=n100?[100]:slot<=n100+n200?[200]:[300,400]
      const rank=c=>[
        Number(departments.has(c.department)),
        c.coverage,
        Number(c.level!==levels[(rotation+slot-1)%levels.length]),
        c.lastServed||0
      ]
      const candidates=courses.filter(c=>c.verified&&c.scope&&!c.covered&&!used.has(c.scope)&&levels.includes(c.level)&&Number.isFinite(c.coverage))
      candidates.sort((a,b)=>{
        const x=rank(a),y=rank(b)
        for(let i=0;i<x.length;i++)if(x[i]!==y[i])return x[i]-y[i]
        return a.scope.localeCompare(b.scope)
      })
      const choice=candidates[0]
      if(!choice){missing.push({lane,slot,levels});continue}
      used.add(choice.scope)
      departments.add(choice.department)
      result.push({lane,slot,...choice})
    }
  }
  const late=new Set([...existing,...result].filter(x=>x.lane==='0920').map(x=>x.department))
  return {result,missing,departmentGap:Math.max(0,30-late.size)}
}
