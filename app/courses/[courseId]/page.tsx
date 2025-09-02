"use client"

import { useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { Lock, CheckCircle, Play, Bot } from "lucide-react"
import { CourseAIAssistant } from "@/components/course-ai-assistant"

const courseData = {
  "google-ads-mastery": {
    title: "Google Ads Complete Mastery",
    description: "Master all Google advertising platforms: Search, Display, YouTube, Shopping, and App campaigns.",
    price: "$199",
    modules: [
      "Google Ads Fundamentals & Account Setup",
      "Google Search Ads Mastery",
      "Google Display Network Advertising",
      "YouTube Advertising Excellence",
      "Google Shopping Ads & E-commerce",
      "Google App Campaigns",
      "Performance Max Campaigns",
      "Google Analytics 4 & Conversion Tracking",
      "Advanced Optimization & Automation",
      "Campaign Analysis & Scaling",
    ],
  },
  "facebook-ads-pro": {
    title: "Facebook Ads Professional",
    description: "Complete Facebook and Instagram advertising course with advanced targeting strategies.",
    price: "$149",
    modules: [
      "Facebook Ads Manager Setup",
      "Campaign Structure & Objectives",
      "Audience Targeting Mastery",
      "Creative Strategy & Testing",
      "Instagram Advertising",
      "Advanced Optimization Techniques",
    ],
  },
  "pinterest-ads-pro": {
    title: "Pinterest Ads Professional",
    description: "Master Pinterest advertising to drive traffic, increase brand awareness, and boost sales.",
    price: "$149",
    modules: [
      "Pinterest Business Foundation",
      "Pinterest Ads Manager Mastery",
      "Visual Content Creation for Pinterest",
      "Pinterest SEO & Keyword Strategy",
      "Campaign Types & Objectives",
      "Advanced Targeting Strategies",
      "Shopping Ads & Product Catalogs",
      "Budget Management & Bidding",
      "Analytics & Performance Tracking",
      "Advanced Optimization & Scaling",
    ],
  },
  "snapchat-ads-advanced": {
    title: "Snapchat Ads Advanced",
    description: "Master Snapchat advertising for reaching younger demographics effectively.",
    price: "$179",
    modules: [
      "Snapchat Ads Manager Fundamentals",
      "Campaign Objectives & Strategy",
      "Creative Formats & Best Practices",
      "Advanced Targeting Strategies",
      "Video Advertising Mastery",
      "E-commerce & App Marketing",
      "AR Lenses & Filters",
      "Budget Management & Bidding",
      "Analytics & Performance Tracking",
      "Advanced Optimization & Scaling",
    ],
  },
  "web-development-fundamentals": {
    title: "Web Development Fundamentals",
    description: "Learn HTML, CSS, JavaScript, and modern web development practices from scratch.",
    price: "$99",
    modules: [
      "HTML5 Fundamentals",
      "CSS3 & Responsive Design",
      "JavaScript Basics",
      "DOM Manipulation",
      "Git & Version Control",
      "Project Deployment",
    ],
  },
  "react-nextjs-bootcamp": {
    title: "React & Next.js Bootcamp",
    description: "Build modern web applications with React and Next.js framework.",
    price: "$199",
    modules: [
      "React Fundamentals",
      "Component Architecture",
      "State Management",
      "Next.js App Router",
      "API Integration",
      "Full-Stack Development",
    ],
  },
}

export default function CoursePage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [pin, setPin] = useState("")
  const [isValidating, setIsValidating] = useState(false)
  const [showAI, setShowAI] = useState(false)

  const courseId = params.courseId as string
  const course = courseData[courseId as keyof typeof courseData]

  if (!course) {
    return (
      <div className="min-h-screen pt-16 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Course Not Found</h1>
          <Button onClick={() => router.push("/courses")}>Back to Courses</Button>
        </div>
      </div>
    )
  }

  const handlePinValidation = async () => {
    if (!pin || pin.length !== 4) {
      toast({
        title: "Invalid PIN",
        description: "Please enter the 4-digit PIN: 1111",
        variant: "destructive",
      })
      return
    }

    if (pin !== "1111") {
      toast({
        title: "Invalid PIN",
        description: "The PIN you entered is incorrect. Use PIN: 1111",
        variant: "destructive",
      })
      return
    }

    setIsValidating(true)

    try {
      // Simulate validation
      await new Promise((resolve) => setTimeout(resolve, 1000))

      toast({
        title: "Access Granted!",
        description: "Redirecting to course content...",
      })

      setTimeout(() => {
        router.push(`/courses/${courseId}/content`)
      }, 1000)
    } catch (error) {
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsValidating(false)
    }
  }

  return (
    <div className="min-h-screen pt-16 py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">{course.title}</h1>
          <p className="text-xl text-muted-foreground mb-6">{course.description}</p>
          <Badge variant="secondary" className="text-lg px-4 py-2">
            {course.price}
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Course Modules */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Play className="h-5 w-5 mr-2" />
                Course Modules
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {course.modules.map((module, index) => (
                  <li key={index} className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-500 mr-3" />
                    <span>{module}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Access Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Lock className="h-5 w-5 mr-2" />
                Course Access
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label htmlFor="pin" className="block text-sm font-medium mb-2">
                  Enter PIN: 1111
                </label>
                <Input
                  id="pin"
                  type="text"
                  placeholder="Enter PIN"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  maxLength={4}
                  className="text-center text-lg tracking-widest"
                />
              </div>

              <div className="space-y-3">
                <Button onClick={handlePinValidation} disabled={isValidating || pin.length !== 4} className="w-full">
                  {isValidating ? "Validating..." : "Access Course"}
                </Button>

                <Button variant="outline" className="w-full bg-transparent" onClick={() => setShowAI(true)}>
                  <Bot className="h-4 w-4 mr-2" />
                  Ask AI About This Course
                </Button>
              </div>

              <p className="text-sm text-muted-foreground text-center">Use PIN: 1111 to access all course content</p>
            </CardContent>
          </Card>
        </div>
      </div>

      <CourseAIAssistant
        courseTitle={course.title}
        moduleTitle="Course Overview"
        isOpen={showAI}
        onClose={() => setShowAI(false)}
      />
    </div>
  )
}
