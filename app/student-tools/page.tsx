import type { Metadata } from "next"
import { ComingSoon } from "@/components/coming-soon"
export const metadata: Metadata = { title: "Student Tools", description: "Simple tools to help FUOYE students stay organised and ahead.", robots: { index: false, follow: true } }
export default function Page() { return <ComingSoon title="Student Tools" tagline="Stay organised and ahead." feature="student-tools" features={[{ icon: "calculator", title: "GPA calculator", description: "Track your academic progress with less guesswork." }, { icon: "clock", title: "Class timetable", description: "Keep your week visible and organised." }, { icon: "sparkles", title: "Deadline and exam reminders", description: "Stay ahead of the moments that matter." }]} /> }
