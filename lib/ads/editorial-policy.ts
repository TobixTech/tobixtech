import type {SlotKey} from "@/lib/ads/studio"

// Conservative allowlist while AdSense review and consent setup are pending.
export function isEditorialAdPath(path:string):boolean {
 return path==="/" || path==="/jamb-guide" || /^\/guides\/[a-z0-9-]+$/.test(path)
}

/** House/direct ads have a separate placement policy from external ad tags. */
export function isInternalAdPlacement(path:string, slot:SlotKey):boolean {
 if(isEditorialAdPath(path))return true
 switch(slot){
  case "accommodation_results": return path==="/accommodation"
  case "exam_catalog": return path==="/exam-practice"
  case "study_resources_inline": return path==="/study-resources" || /^\/study-resources\/guides\/[a-z0-9-]+$/.test(path)
  case "admission_guide": return path==="/admission"
  case "courses_header": return path==="/courses"
  default: return false
 }
}
