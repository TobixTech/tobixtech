"use client"

import { useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { Lock, CheckCircle, Play, Sparkles } from "lucide-react"
import { PaystackPayment } from "@/components/paystack-payment"

const courseData = {
  "meta-facebook-ads": {
    title: "Meta Facebook Ads Mastery",
    description: "Complete guide to Facebook advertising, from setup to advanced optimization strategies.",
    price: "$97",
    modules: [
      "Facebook Ads Manager Setup",
      "Campaign Structure & Objectives",
      "Audience Targeting Mastery",
      "Creative Strategy & Testing",
      "Budget Optimization",
      "Analytics & Reporting",
    ],
  },
  "web-development-fundamentals": {
    title: "Web Development Fundamentals",
    description: "Learn HTML, CSS, JavaScript, and modern web development practices from scratch.",
    price: "$127",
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
    price: "$197",
    modules: [
      "React Fundamentals",
      "Component Architecture",
      "State Management",
      "Next.js App Router",
      "API Integration",
      "Full-Stack Development",
    ],
  },
  "google-ads-mastery": {
    title: "Google Ads Complete Mastery",
    description:
      "Master Google Ads from basics to advanced strategies. Learn Search, Display, YouTube, and Shopping campaigns.",
    price: "$89",
    modules: [
      "Google Ads Account Setup & Basics",
      "Search & Display Campaigns",
      "YouTube & Shopping Ads",
      "Advanced Optimization Strategies",
      "Analytics & Performance Tracking",
    ],
  },
  "pinterest-ads-pro": {
    title: "Pinterest Ads Professional",
    description: "Learn Pinterest advertising strategies to drive traffic and sales with visual content marketing.",
    price: "$59",
    modules: ["Pinterest Business Setup", "Pin Creation & Strategy", "Campaign Management", "Optimization & Analytics"],
  },
  "snapchat-ads-advanced": {
    title: "Snapchat Ads Advanced",
    description: "Master Snapchat advertising to reach younger audiences with engaging AR and video content.",
    price: "$79",
    modules: ["Snapchat Ads Manager Setup", "AR Lens & Video Ads", "Audience Targeting", "Campaign Optimization"],
  },
  "tiktok-ads-mastery": {
    title: "TikTok Ads Complete Mastery",
    description: "Learn TikTok advertising to reach Gen Z and millennials with viral video content strategies.",
    price: "$89",
    modules: [
      "TikTok Ads Manager Setup",
      "Video Content Creation",
      "Viral Marketing Strategies",
      "Performance Optimization",
    ],
  },
  "other-ads-coming-soon": {
    title: "Other Advertising Platforms",
    description: "COMING SOON....... More advertising platforms and strategies will be available soon!",
    price: "TBA",
    modules: [
      "LinkedIn Ads (Coming Soon)",
      "Twitter Ads (Coming Soon)",
      "Reddit Ads (Coming Soon)",
      "Quora Ads (Coming Soon)",
      "And many more...",
    ],
  },
}

export default function CoursePage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [pin, setPin] = useState("")
  const [isValidating, setIsValidating] = useState(false)

  const courseId = params.courseId as string
  const course = courseData[courseId as keyof typeof courseData]

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center animate-fadeInUp">
          <h1 className="text-2xl font-bold mb-4 text-foreground">Course Not Found</h1>
          <Button onClick={() => router.push("/courses")} className="btn-hover">
            Back to Courses
          </Button>
        </div>
      </div>
    )
  }

  if (courseId === "other-ads-coming-soon") {
    return (
      <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24 relative z-10">
        <div className="max-w-4xl mx-auto text-center animate-fadeInUp">
          <div className="mb-8">
            <Sparkles className="h-16 w-16 mx-auto text-cyan-500 animate-pulse" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4 gradient-text">{course.title}</h1>
          <p className="text-xl text-foreground/80 mb-8">{course.description}</p>

          <div className="bg-gradient-to-br from-cyan-50 to-blue-50 dark:from-cyan-950/30 dark:to-blue-950/30 rounded-2xl p-12 mb-8 border border-cyan-200 dark:border-cyan-800">
            <h2 className="text-3xl font-bold mb-6 gradient-text">COMING SOON......</h2>
            <p className="text-lg text-foreground/70 mb-6">
              We're working hard to bring you more advertising platforms including:
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div className="p-4 bg-white dark:bg-slate-800 rounded-lg shadow-md hover:shadow-lg transition-shadow">
                <span className="text-foreground">LinkedIn Ads</span>
              </div>
              <div className="p-4 bg-white dark:bg-slate-800 rounded-lg shadow-md hover:shadow-lg transition-shadow">
                <span className="text-foreground">Twitter Ads</span>
              </div>
              <div className="p-4 bg-white dark:bg-slate-800 rounded-lg shadow-md hover:shadow-lg transition-shadow">
                <span className="text-foreground">Reddit Ads</span>
              </div>
              <div className="p-4 bg-white dark:bg-slate-800 rounded-lg shadow-md hover:shadow-lg transition-shadow">
                <span className="text-foreground">Quora Ads</span>
              </div>
            </div>
          </div>

          <Button onClick={() => router.push("/courses")} className="btn-hover">
            Back to Courses
          </Button>
        </div>
      </div>
    )
  }

  const handlePinValidation = async () => {
    if (!pin || pin.length !== 5) {
      toast({
        title: "Invalid PIN",
        description: "Please enter a 5-digit PIN",
        variant: "destructive",
      })
      return
    }

    setIsValidating(true)

    try {
      const response = await fetch("/api/validate-pin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          courseId,
          pin,
        }),
      })

      const data = await response.json()

      if (data.valid) {
        document.cookie = `course-access=${courseId}-${pin}; path=/; max-age=86400; secure; samesite=strict`

        toast({
          title: "Access Granted!",
          description: "Redirecting to course content...",
        })

        setTimeout(() => {
          router.push(`/courses/${courseId}/content`)
        }, 1000)
      } else {
        toast({
          title: "Invalid PIN",
          description: "The PIN you entered is incorrect. Please try again.",
          variant: "destructive",
        })
      }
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

  const handlePaymentSuccess = (receivedPin: string) => {
    setPin(receivedPin)
    // Auto-fill the PIN field
    setTimeout(() => {
      toast({
        title: "PIN Ready!",
        description: "Your PIN has been filled in. Click Validate PIN to continue.",
      })
    }, 500)
  }

  return (
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24 relative z-10">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12 animate-fadeInUp">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 gradient-text">{course.title}</h1>
          <p className="text-xl text-foreground/80 mb-6">{course.description}</p>
          <Badge
            variant="secondary"
            className="text-lg px-6 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white"
          >
            {course.price}
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card className="card-hover border-cyan-200 dark:border-cyan-800 animate-slideInLeft bg-card">
            <CardHeader>
              <CardTitle className="flex items-center text-cyan-600 dark:text-cyan-400">
                <Play className="h-5 w-5 mr-2" />
                Course Modules
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {course.modules.map((module, index) => (
                  <li key={index} className="flex items-center group text-foreground">
                    <CheckCircle className="h-4 w-4 text-cyan-500 mr-3 group-hover:scale-110 transition-transform" />
                    <span>{module}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card
            className="card-hover border-cyan-200 dark:border-cyan-800 animate-slideInLeft bg-card"
            style={{ animationDelay: "0.1s" }}
          >
            <CardHeader>
              <CardTitle className="flex items-center text-cyan-600 dark:text-cyan-400">
                <Lock className="h-5 w-5 mr-2" />
                Course Access
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label htmlFor="pin" className="block text-sm font-medium mb-2 text-foreground">
                  Enter your 5-digit PIN
                </label>
                <Input
                  id="pin"
                  type="password"
                  inputMode="numeric"
                  placeholder="•••••"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 5))}
                  maxLength={5}
                  className="text-center text-2xl tracking-[0.5em] border-cyan-200 dark:border-cyan-800 bg-background text-foreground"
                />
              </div>

              <div className="space-y-3">
                <Button
                  onClick={handlePinValidation}
                  disabled={isValidating || pin.length !== 5}
                  className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white btn-hover"
                >
                  {isValidating ? "Validating..." : "Validate PIN"}
                </Button>

                <PaystackPayment courseTitle={course.title} price={course.price} onSuccess={handlePaymentSuccess} />
              </div>

              <p className="text-sm text-foreground/70 text-center">
                Don't have a PIN? Purchase instant access above or contact support.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
