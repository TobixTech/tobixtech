import { createClient } from "@/lib/supabase/server"

export interface CutoffMark {
  id: string
  department_id: string
  department_name: string
  jamb_cutoff: number
  post_utme?: number
  academic_year: string
  updated_by?: string
  updated_at: string
  notes?: string
}

/**
 * Get cutoff marks for a specific academic year
 * Falls back to departments.jamb_cutoff if cutoff_marks table is empty
 */
export async function getCutoffMarks(academicYear: string = "2026/2027") {
  try {
    const supabase = await createClient()
    
    // Try to get from cutoff_marks table first (admin-managed)
    const { data: marks } = await supabase
      .from("cutoff_marks")
      .select("*")
      .eq("academic_year", academicYear)
      .order("department_name")
    
    if (marks && marks.length > 0) {
      return marks as CutoffMark[]
    }
    
    // Fallback: get from departments table if cutoff_marks is empty
    const { data: departments } = await supabase
      .from("departments")
      .select("id, name, jamb_cutoff, post_utme")
      .order("name")
    
    if (departments) {
      return departments.map((dept) => ({
        id: dept.id,
        department_id: dept.id,
        department_name: dept.name,
        jamb_cutoff: dept.jamb_cutoff,
        post_utme: dept.post_utme,
        academic_year: academicYear,
        updated_at: new Date().toISOString(),
      })) as CutoffMark[]
    }
    
    return []
  } catch (err) {
    console.error("[v0] Error fetching cutoff marks:", err)
    return []
  }
}

/**
 * Get cutoff mark for a specific department
 */
export async function getDepartmentCutoff(
  departmentId: string,
  academicYear: string = "2026/2027"
) {
  try {
    const supabase = await createClient()
    
    // Try cutoff_marks table first
    const { data: mark } = await supabase
      .from("cutoff_marks")
      .select("*")
      .eq("department_id", departmentId)
      .eq("academic_year", academicYear)
      .maybeSingle()
    
    if (mark) {
      return mark as CutoffMark
    }
    
    // Fallback to departments table
    const { data: dept } = await supabase
      .from("departments")
      .select("id, name, jamb_cutoff, post_utme")
      .eq("id", departmentId)
      .maybeSingle()
    
    if (dept) {
      return {
        id: dept.id,
        department_id: dept.id,
        department_name: dept.name,
        jamb_cutoff: dept.jamb_cutoff,
        post_utme: dept.post_utme,
        academic_year: academicYear,
        updated_at: new Date().toISOString(),
      } as CutoffMark
    }
    
    return null
  } catch (err) {
    console.error("[v0] Error fetching department cutoff:", err)
    return null
  }
}
