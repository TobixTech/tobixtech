import type { Metadata } from "next"
import { ComingSoon } from "@/components/coming-soon"

export const metadata: Metadata = {
  title: "Student Tools for University Life",
  description: "A growing toolkit for university students, including GPA planning, class timetables, and study reminders.",
  alternates: { canonical: "https://tobixfuoye.com.ng/student-tools" },
}

export default function Page() {
  return (
    <ComingSoon
      title="Student Tools"
      tagline="Practical tools for students across universities."
      feature="student-tools"
      features={[
        { icon: "calculator", title: "GPA calculator", description: "Plan and track your academic progress across common grading systems." },
        { icon: "clock", title: "Class timetable", description: "Keep your lectures and study sessions organised in one place." },
        { icon: "sparkles", title: "Deadline and exam reminders", description: "Stay ahead of the moments that matter throughout your semester." },
      ]}
    />
  )
}
