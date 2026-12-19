export type Campus = { id: string; name: string; label: string; initials: string; available: boolean }
export const campuses: readonly Campus[] = [
  {id:"fuoye",name:"TobixFuoye",label:"Federal University Oye-Ekiti",initials:"FU",available:true},
  {id:"oau",name:"OAU",label:"Not available in this beta",initials:"OA",available:false},
  {id:"uniabuja",name:"UniAbuja",label:"Not available in this beta",initials:"UA",available:false},
]
export const campusStorageKey = "unibix:campus:selected"
export function usableCampus(id: string | null | undefined) {
  return campuses.find(c => c.id === id && c.available) ?? null
}
