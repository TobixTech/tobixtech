/** Zero is an explicit unlimited campaign; missing legacy values default to three. */
export function campaignCapReached(limit: number | null | undefined, views: number) {
 const cap=typeof limit==="number"&&Number.isSafeInteger(limit)&&limit>=0?limit:3
 return cap>0&&Number.isFinite(views)&&views>=cap
}

/** Walk the stable campaign order instead of re-indexing a filtered shortlist. */
export function chooseRotatingCampaign<T extends {id:string}>(campaigns:readonly T[],rotation:number,avoid:ReadonlySet<string>):T|null {
 if(!campaigns.length)return null
 const start=rotation%campaigns.length
 for(let offset=0;offset<campaigns.length;offset++){
  const option=campaigns[(start+offset)%campaigns.length]
  if(!avoid.has(option.id))return option
 }
 return campaigns[start]
}
