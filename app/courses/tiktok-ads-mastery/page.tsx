"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Lock, BookOpen, Clock, Users, TrendingUp, Target, Zap } from "lucide-react"

const courseData = {
  title: "TikTok Ads Mastery",
  description:
    "Master TikTok advertising with advanced strategies for Gen Z and millennial audiences. Learn to create viral ad content, optimize campaigns, and maximize ROI on the world's fastest-growing social platform.",
  price: "$89",
  duration: "6 weeks",
  level: "Intermediate",
  modules: [
    "Module 1: TikTok Ads Platform Overview",
    "Module 2: Audience Research & Targeting",
    "Module 3: Creative Content Strategy",
    "Module 4: Campaign Setup & Optimization",
    "Module 5: Advanced Bidding Strategies",
    "Module 6: Analytics & Performance Tracking",
  ],
}

export default function TikTokAdsCoursePage() {
  const [pin, setPin] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      const response = await fetch("/api/validate-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin: pin.trim(),
          courseId: "tiktok-ads-mastery",
        }),
      })

      const data = await response.json()

      if (data.success) {
        router.push("/courses/tiktok-ads-mastery/content")
      } else {
        setError("Invalid PIN. Please check your PIN and try again.")
      }
    } catch (error) {
      setError("Something went wrong. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen pt-16 bg-gradient-to-br from-pink-50 to-purple-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Course Header */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <TrendingUp className="h-10 w-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">{courseData.title}</h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-6 max-w-3xl mx-auto">{courseData.description}</p>

          <div className="flex flex-wrap justify-center gap-4 mb-8">
            <Badge variant="secondary" className="flex items-center gap-2 px-4 py-2">
              <BookOpen className="h-4 w-4" />
              {courseData.level}
            </Badge>
            <Badge variant="secondary" className="flex items-center gap-2 px-4 py-2">
              <Clock className="h-4 w-4" />
              {courseData.duration}
            </Badge>
            <Badge variant="secondary" className="flex items-center gap-2 px-4 py-2">
              <Users className="h-4 w-4" />
              {courseData.price}
            </Badge>
          </div>
        </div>

        {/* Course Features */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <Card className="text-center">
            <CardContent className="pt-6">
              <Target className="h-12 w-12 text-pink-500 mx-auto mb-4" />
              <h3 className="font-semibold mb-2">Advanced Targeting</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Master TikTok's unique audience targeting and interest-based advertising
              </p>
            </CardContent>
          </Card>
          <Card className="text-center">
            <CardContent className="pt-6">
              <Zap className="h-12 w-12 text-purple-500 mx-auto mb-4" />
              <h3 className="font-semibold mb-2">Viral Content</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Learn to create engaging ad content that resonates with TikTok users
              </p>
            </CardContent>
          </Card>
          <Card className="text-center">
            <CardContent className="pt-6">
              <TrendingUp className="h-12 w-12 text-indigo-500 mx-auto mb-4" />
              <h3 className="font-semibold mb-2">ROI Optimization</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Maximize your return on ad spend with proven optimization strategies
              </p>
            </CardContent>
          </Card>
        </div>

        {/* PIN Entry Form */}
        <Card className="max-w-md mx-auto mb-12">
          <CardHeader className="text-center">
            <div className="w-16 h-16 bg-pink-100 dark:bg-pink-900 rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock className="h-8 w-8 text-pink-600 dark:text-pink-400" />
            </div>
            <CardTitle>Enter Course PIN</CardTitle>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Enter your PIN to access the TikTok Ads Mastery course
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                type="text"
                placeholder="Enter your PIN"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="text-center text-lg"
                disabled={isLoading}
              />

              {error && <p className="text-red-500 text-sm text-center">{error}</p>}

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600"
                disabled={isLoading || !pin.trim()}
              >
                {isLoading ? "Validating..." : "Access Course"}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Don't have a PIN?</p>
              <Button
                variant="outline"
                onClick={() =>
                  window.open(
                    "mailto:tobixtechcourses@gmail.com?subject=Course PIN Request - TikTok Ads Mastery",
                    "_blank",
                  )
                }
              >
                Request PIN
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Course Modules */}
        <div>
          <h2 className="text-2xl font-bold text-center mb-8">Course Modules</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {courseData.modules.map((module, index) => (
              <div key={index} className="flex items-center p-4 bg-white dark:bg-slate-800 rounded-lg shadow">
                <div className="w-8 h-8 bg-gradient-to-r from-pink-500 to-purple-500 text-white rounded-full flex items-center justify-center mr-3 text-sm font-bold">
                  {index + 1}
                </div>
                <span className="text-gray-900 dark:text-white">{module}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
