export const campusTabs=["home","cbt","study","campus","profile"] as const
export type CampusTab=typeof campusTabs[number]
export const campusSections=["study-partners","talk","news","housing","roommates","housing-payments","housing-report","tobix-ai","offline-cbt","cbt-history","app-support"] as const
export type CampusView=CampusTab|typeof campusSections[number]
export function tabForView(view:CampusView):CampusTab{
  if(view==="offline-cbt"||view==="cbt-history")return "cbt"
  if(view==="app-support")return "profile"
  return (campusSections as readonly string[]).includes(view)?"campus":view as CampusTab
}
export function campusBack(view:CampusView):CampusView|null{
  if(view==="home")return null
  if(view==="offline-cbt"||view==="cbt-history")return "cbt"
  if(view==="app-support")return "profile"
  if(view==="housing-payments"||view==="housing-report")return "housing"
  return tabForView(view)==="campus"&&view!=="campus"?"campus":"home"
}
export function tabOffset(view:CampusView,width:number){
  return campusTabs.indexOf(tabForView(view))*Math.max(0,Number.isFinite(width)?width:0)/campusTabs.length
}
