export const adminRoot = "/admin/unibix"

export const sectionGroups = [
  {
    label: "Student operations",
    items: [
      { id: "student-support", title: "Student support", description: "Read app feedback and respond to support requests.", icon: "support" },
      { id: "housing", title: "Housing", description: "Review booking requests, hostel reports and room reviews.", icon: "housing" },
      { id: "marketplace", title: "Marketplace", description: "Approve listings and review reports.", icon: "marketplace", flag: "UNIBIX_MARKETPLACE_ENABLED" },
      { id: "anonymous-talk", title: "Anonymous Talk", description: "Moderate submissions and student reports.", icon: "talk", flag: "UNIBIX_ANONYMOUS_TALK_ENABLED" },
    ],
  },
  {
    label: "Study and rewards",
    items: [
      { id: "offline-practice", title: "Offline practice", description: "Find published packs and courses that still need downloads.", icon: "study" },
      { id: "weekly-cbt", title: "Weekly CBT", description: "Review challenge standings and airtime rewards.", icon: "cbt", flag: "UNIBIX_WEEKLY_CBT_ENABLED" },
      { id: "drops", title: "Drops", description: "Manage gifts, claims and fulfillment.", icon: "drops", href: "/admin/drops" },
    ],
  },
  {
    label: "App operations",
    items: [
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
    items: group.items.filter(item => !("flag" in item) || process.env[item.flag] === "1"),
  }))
}
