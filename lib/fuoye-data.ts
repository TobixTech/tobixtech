// Shared FUOYE campus, area, and faculty-fee constants.
// Used by the accommodation page (campus tabs + area filter) and the
// admin dashboard. Keeping these in one place means a single edit updates
// every surface that references them.

export type CampusId = "oye" | "ikole"

export interface Campus {
  id: CampusId
  label: string
  /** Areas/towns students commonly live in for this campus. */
  areas: string[]
}

export const CAMPUSES: Campus[] = [
  {
    id: "oye",
    label: "Oye Campus",
    areas: ["Oye", "Oye Egbo", "Isan", "Ilupeju", "Ayegbaju", "Idofin"],
  },
  {
    id: "ikole",
    label: "Ikole Campus",
    areas: ["Ikole-Ekiti"],
  },
]

export function getCampus(id: string | null | undefined): Campus | undefined {
  return CAMPUSES.find((c) => c.id === id)
}

export function campusLabel(id: string | null | undefined): string {
  return getCampus(id ?? "oye")?.label ?? "Oye Campus"
}

// All areas across every campus (handy for admin dropdowns).
export const ALL_AREAS: string[] = CAMPUSES.flatMap((c) => c.areas)

/**
 * FUOYE school-fee estimate bands by faculty grouping (2026/2027).
 * Federal universities charge minimal tuition; the bulk is service,
 * registration, faculty and departmental charges, so amounts vary by
 * programme. These are ESTIMATES — students must confirm the exact figure
 * on their portal invoice. Returning students pay less (no fresh-student
 * acceptance/registration charges).
 */
export interface FeeBand {
  id: string
  label: string
  /** Example departments in this band, shown to help students self-select. */
  examples: string
  fresh: number
  returning: number
}

export const FEE_BANDS: FeeBand[] = [
  {
    id: "arts-sci-edu-agric",
    label: "Arts, Sciences, Education & Agriculture",
    examples: "English, History, Physics, Chemistry, Biology, Economics, Education, Agric, Computer Science",
    fresh: 190000,
    returning: 150000,
  },
  {
    id: "engineering",
    label: "Engineering & Technology",
    examples: "Civil, Mechanical, Electrical, Computer, Mechatronics, Agricultural Engineering",
    fresh: 240000,
    returning: 195000,
  },
  {
    id: "law-nursing-pharmacy",
    label: "Law, Nursing & Pharmacy",
    examples: "Law, Nursing Science, Pharmacy, Medical Laboratory Science, Physiology, Anatomy",
    fresh: 290000,
    returning: 235000,
  },
  {
    id: "medicine",
    label: "Medicine & Surgery",
    examples: "Medicine & Surgery (MBBS), and other clinical programmes",
    fresh: 390000,
    returning: 320000,
  },
]

export function getFeeBand(id: string | null | undefined): FeeBand {
  return FEE_BANDS.find((b) => b.id === id) ?? FEE_BANDS[0]
}
