"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { CheckCircle2, Lock, BookOpen, Trophy, Clock } from "lucide-react"
import Link from "next/link"
import { PaystackPayment } from "@/components/paystack-payment"
import { CourseContentWithAI } from "@/components/course-content-with-ai"

const COURSE_PIN = "22334"

export default function PinterestAdsProPage() {
  const [pin, setPin] = useState("")
  const [isUnlocked, setIsUnlocked] = useState(false)
  const [error, setError] = useState("")
  const [isValidating, setIsValidating] = useState(false)

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsValidating(true)

    try {
      const response = await fetch("/api/validate-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin, courseId: "pinterest-ads-pro" }),
      })

      const data = await response.json()

      if (data.valid) {
        setIsUnlocked(true)
      } else {
        setError("Invalid PIN. Please try again or purchase access.")
      }
    } catch (error) {
      setError("An error occurred. Please try again.")
    } finally {
      setIsValidating(false)
    }
  }

  const handlePaymentSuccess = () => {
    setPin(COURSE_PIN)
    setIsUnlocked(true)
  }

  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-muted/20 py-12 px-4">
        <div className="max-w-4xl mx-auto">
          <Card className="border-2">
            <CardHeader className="text-center space-y-4">
              <div className="mx-auto w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center">
                <Lock className="h-8 w-8 text-red-500" />
              </div>
              <CardTitle className="text-3xl font-bold">Pinterest Ads Pro</CardTitle>
              <CardDescription className="text-lg">Master Pinterest advertising for business growth</CardDescription>
            </CardHeader>

            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-3 gap-4 text-center">
                <div className="p-4 rounded-lg bg-muted/50">
                  <BookOpen className="h-6 w-6 mx-auto mb-2 text-red-500" />
                  <p className="font-semibold">10 Modules</p>
                  <p className="text-sm text-muted-foreground">Comprehensive Content</p>
                </div>
                <div className="p-4 rounded-lg bg-muted/50">
                  <Clock className="h-6 w-6 mx-auto mb-2 text-red-500" />
                  <p className="font-semibold">6 Hours</p>
                  <p className="text-sm text-muted-foreground">Video Content</p>
                </div>
                <div className="p-4 rounded-lg bg-muted/50">
                  <Trophy className="h-6 w-6 mx-auto mb-2 text-red-500" />
                  <p className="font-semibold">Certificate</p>
                  <p className="text-sm text-muted-foreground">Upon Completion</p>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold text-lg">What You'll Learn:</h3>
                <ul className="space-y-2">
                  {[
                    "Pinterest Ads fundamentals and strategy",
                    "Creating high-converting Pin designs",
                    "Audience targeting and segmentation",
                    "Campaign optimization techniques",
                    "Shopping ads and product catalogs",
                    "Analytics and performance tracking",
                  ].map((item, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <CheckCircle2 className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t pt-6 space-y-4">
                <form onSubmit={handlePinSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Enter Your Course PIN</label>
                    <Input
                      type="password"
                      inputMode="numeric"
                      maxLength={5}
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      placeholder="Enter 5-digit PIN"
                      className="text-center text-lg tracking-widest"
                    />
                  </div>
                  {error && <p className="text-sm text-destructive">{error}</p>}
                  <Button type="submit" className="w-full" disabled={pin.length !== 5 || isValidating}>
                    {isValidating ? "Validating..." : "Unlock Course"}
                  </Button>
                </form>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">Or</span>
                  </div>
                </div>

                <PaystackPayment
                  courseId="pinterest-ads-pro"
                  courseName="Pinterest Ads Pro"
                  amount={12000}
                  onSuccess={handlePaymentSuccess}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <CourseContentWithAI>
      <div className="min-h-screen bg-gradient-to-b from-background to-muted/20 py-8 px-4">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold">Pinterest Ads Pro</h1>
              <p className="text-muted-foreground mt-2">Master Pinterest advertising strategies</p>
            </div>
            <Badge variant="default" className="text-lg px-4 py-2 bg-red-500">
              <CheckCircle2 className="mr-2 h-5 w-5" />
              Unlocked
            </Badge>
          </div>

          <Link href="/courses/pinterest-ads-pro/content">
            <Button size="lg" className="w-full md:w-auto bg-red-500 hover:bg-red-600">
              <BookOpen className="mr-2 h-5 w-5" />
              Start Learning
            </Button>
          </Link>

          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="curriculum">Curriculum</TabsTrigger>
              <TabsTrigger value="resources">Resources</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Course Overview</CardTitle>
                </CardHeader>
                <CardContent className="prose dark:prose-invert max-w-none">
                  <p>
                    Welcome to Pinterest Ads Pro! Learn how to leverage Pinterest's unique visual platform for powerful
                    advertising campaigns.
                  </p>
                  <h3>Why Pinterest Advertising?</h3>
                  <ul>
                    <li>97% of Pinterest searches are unbranded</li>
                    <li>High purchase intent audience</li>
                    <li>Long-lasting Pin visibility</li>
                    <li>Perfect for e-commerce and visual brands</li>
                  </ul>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="curriculum" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Course Curriculum</CardTitle>
                  <CardDescription>10 comprehensive modules</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[
                      { title: "Introduction to Pinterest Ads", lessons: 4, duration: "35 min" },
                      { title: "Setting Up Business Account", lessons: 5, duration: "45 min" },
                      { title: "Pin Design Best Practices", lessons: 6, duration: "1 hour" },
                      { title: "Campaign Types and Objectives", lessons: 5, duration: "40 min" },
                      { title: "Audience Targeting", lessons: 6, duration: "50 min" },
                      { title: "Shopping Ads Strategy", lessons: 7, duration: "1 hour" },
                      { title: "Budget and Bidding", lessons: 5, duration: "35 min" },
                      { title: "Campaign Optimization", lessons: 6, duration: "45 min" },
                      { title: "Pinterest Analytics", lessons: 5, duration: "40 min" },
                      { title: "Advanced Strategies", lessons: 6, duration: "50 min" },
                    ].map((module, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-4 rounded-lg border hover:border-red-500/50 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center">
                            <span className="font-semibold text-red-500">{index + 1}</span>
                          </div>
                          <div>
                            <p className="font-semibold">{module.title}</p>
                            <p className="text-sm text-muted-foreground">
                              {module.lessons} lessons • {module.duration}
                            </p>
                          </div>
                        </div>
                        <CheckCircle2 className="h-5 w-5 text-muted-foreground" />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="resources" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Course Resources</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4">
                    {[
                      "Pinterest Ads Campaign Planner",
                      "Pin Design Templates",
                      "Audience Research Guide",
                      "Shopping Ads Setup Checklist",
                      "Pinterest Analytics Dashboard",
                      "Optimization Playbook",
                    ].map((resource, index) => (
                      <div key={index} className="flex items-center justify-between p-4 rounded-lg border">
                        <p className="font-medium">{resource}</p>
                        <Button variant="outline" size="sm">
                          Download
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </CourseContentWithAI>
  )
}
