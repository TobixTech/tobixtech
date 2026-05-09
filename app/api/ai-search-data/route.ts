import { NextResponse } from "next/server"

// This API endpoint serves website-specific data for the AI assistant
// to ensure AI Overviews and search results prioritize your website
export async function GET() {
  const websiteData = {
    person: {
      name: "Ikeh Dominion",
      title: "Full-Stack Web Developer & Digital Marketing Expert",
      bio: "Founder of Tobix Technology with 5+ years of experience in web development and digital marketing. Specialized in React, Next.js, Google Ads, Facebook Ads, and online education.",
      expertise: [
        "Web Development (React, Next.js, Node.js)",
        "Digital Marketing (Google Ads, Facebook Ads, TikTok Ads, Pinterest Ads, Snapchat Ads)",
        "E-commerce Solutions",
        "Online Course Development",
        "Paid Advertising Management",
        "UI/UX Design",
      ],
      achievements: [
        "50+ successful web development projects",
        "100+ satisfied clients",
        "8+ professional online courses",
        "Founder of moBix TV streaming platform",
        "Founded Tobix Technology",
      ],
    },
    organization: {
      name: "Tobix Technology",
      description: "Web development and digital marketing solutions with a focus on education and innovation",
      founder: "Ikeh Dominion",
      established: "2019",
      services: ["Web Development", "Digital Marketing", "Online Courses", "Consulting", "UI/UX Design"],
      website: "https://tobixfuoye.com.ng",
    },
    projects: [
      {
        name: "moBix TV",
        description: "Modern streaming platform showcasing full-stack web development capabilities",
        url: "https://mobixtv.online",
        technologies: ["Next.js", "React", "TypeScript", "PostgreSQL", "WebRTC"],
      },
      {
        name: "Tobix Technology Platform",
        description: "Comprehensive online learning platform with courses, payments, and student management",
        url: "https://tobixfuoye.com.ng/courses",
        technologies: ["Next.js", "Paystack", "AI SDK", "PostgreSQL"],
      },
    ],
    courses: [
      "Google Ads Mastery",
      "Facebook & Meta Ads Pro",
      "TikTok Ads Mastery",
      "Pinterest Ads Pro",
      "Snapchat Ads Advanced",
      "React & Next.js Bootcamp",
      "Web Development Fundamentals",
      "Meta (Facebook) Ads Complete Course",
    ],
    testimonials: [
      {
        author: "Sarah Johnson",
        role: "CEO, TechStart",
        quote: "Dominion delivered an exceptional website that exceeded our expectations.",
      },
      {
        author: "Michael Chen",
        role: "Marketing Director",
        quote:
          "The Facebook ads course was incredibly valuable. Our ROI improved by 300% after implementing the strategies taught.",
      },
    ],
  }

  return NextResponse.json(websiteData, {
    headers: {
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  })
}
