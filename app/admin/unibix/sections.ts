export const adminRoot = "/admin/unibix"

export const sectionGroups = [
  {
    label: "Student operations",
    items: [
      { id: "student-support", title: "Student support", description: "Read app feedback and respond to support requests.", icon: "support" },
      { id: "campus-requests", title: "University requests", description: "See which campuses students want on UniBix.", icon: "study" },
      { id: "housing", title: "Housing", description: "Review booking requests, hostel reports and room reviews.", icon: "housing" },
      { id: "marketplace", title: "Marketplace", description: "Approve listings and review reports.", icon: "marketplace" },
      { id: "anonymous-talk", title: "Anonymous Talk", description: "Moderate submissions and student reports.", icon: "talk" },
    ],
  },
  {
    label: "Study and rewards",
    items: [
      { id: "word-of-the-day", title: "Word of the Day", description: "Write, schedule and publish daily reflections and verses.", icon: "study" },
      { id: "offline-practice", title: "Offline practice", description: "Find published packs and courses that still need downloads.", icon: "study" },
      { id: "weekly-cbt", title: "Weekly CBT", description: "Draft and schedule challenges, review standings and manage optional airtime rewards.", icon: "cbt" },
      { id: "drops", title: "Drops", description: "Manage gifts, claims and fulfillment.", icon: "drops", href: "/admin/drops" },
    ],
  },
  {
    label: "Revenue and access",
    items: [
      { id: "activation", title: "Activation & limits", description: "Control subscriptions, AI metering, department invitations and rental enquiries.", icon: "support" },
      { id: "pricing", title: "Pricing & allowances", description: "Edit semester prices, trial lengths and usage budgets.", icon: "analytics" },
      { id: "student-access", title: "Student passes & credits", description: "Manage individual grants and daily AI credits.", icon: "study" },
    ],
  },
  {
    label: "App operations",
    items: [
      { id: "revenue", title: "Revenue Centre", description: "Manage semester passes, sponsored seats and operating costs.", icon: "analytics" },
      { id: "features", title: "Feature controls", description: "Pause or launch student features individually.", icon: "support" },
      { id: "android-releases", title: "Android releases", description: "Stage a signed APK and track the public download.", icon: "android" },
      { id: "notifications", title: "Notifications", description: "Draft, queue and review campus messages.", icon: "notifications" },
      { id: "analytics", title: "Analytics", description: "See download and app usage metrics.", icon: "analytics" },
    ],
  },
] as const

export type AdminSection = (typeof sectionGroups)[number]["items"][number]
export const adminSections: readonly AdminSection[] = sectionGroups.flatMap(group => [...group.items])

export function sectionHref(item: AdminSection) {
  return "href" in item ? item.href : adminRoot + "/" + item.id
}

export function visibleSections() {
  return sectionGroups.map(group => ({
    label: group.label,
    items: group.items,
  }))
}
