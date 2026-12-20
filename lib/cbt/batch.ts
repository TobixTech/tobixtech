type Sheet = Record<string,string>
export function changesSince(saved:Sheet, current:Sheet) {
  const changes:Record<string,string|null> = {}
  for(const id of new Set([...Object.keys(saved), ...Object.keys(current)])){
    if(saved[id]!==current[id]) changes[id]=current[id]??null
  }
  return changes
}
export function saveDelay(count:number, ageMs:number, secondsLeft:number) {
  if(count>=5 || secondsLeft<=12) return 0
  return Math.max(0,30000-ageMs)
}
