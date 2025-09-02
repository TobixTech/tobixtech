"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Clock,
  Users,
  BookOpen,
  Award,
  CheckCircle,
  Star,
  TrendingUp,
  Target,
  BarChart3,
  ArrowRight,
  Lock,
  Loader2,
  Camera,
  Sparkles,
} from "lucide-react"

export default function SnapchatAdsAdvancedPage() {
  const [pin, setPin] = useState("")
  const [isValidating, setIsValidating] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (pin.length !== 5) {
      setError("Please enter a 5-digit PIN")
      return
    }

    setIsValidating(true)
    setError("")

    try {
      const response = await fetch("/api/validate-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin, courseId: "snapchat-ads-advanced" }),
      })

      const data = await response.json()

      if (data.success) {
        // Set access cookie
        document.cookie = `course-access=snapchat-ads-advanced; path=/; max-age=86400`
        router.push("/courses/snapchat-ads-advanced/content")
      } else {
        setError(data.message)
      }
    } catch (error) {
      setError("Connection error. Please try again.")
    } finally {
      setIsValidating(false)
    }
  }

  return (
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <Badge className="mb-4 bg-gradient-to-r from-yellow-500 to-orange-600 text-white">
            <Sparkles className="w-3 h-3 mr-1" />
            Advanced Course
          </Badge>
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-yellow-600 to-orange-600 bg-clip-text text-transparent">
            Snapchat Ads Advanced
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-6">
            Master Snapchat advertising with AR technology, advanced targeting, and creative optimization for Gen Z
            engagement
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Course Info */}
          <div className="space-y-8">
            {/* Course Overview */}
            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BookOpen className="h-5 w-5 mr-2 text-yellow-500" />
                  Course Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center">
                    <Clock className="h-4 w-4 mr-2 text-gray-500" />
                    <span className="text-sm">5+ Hours</span>
                  </div>
                  <div className="flex items-center">
                    <Users className="h-4 w-4 mr-2 text-gray-500" />
                    <span className="text-sm">Intermediate</span>
                  </div>
                  <div className="flex items-center">
                    <Award className="h-4 w-4 mr-2 text-gray-500" />
                    <span className="text-sm">Certificate</span>
                  </div>
                  <div className="flex items-center">
                    <Star className="h-4 w-4 mr-2 text-yellow-500" />
                    <span className="text-sm">Premium</span>
                  </div>
                </div>
                <Separator />
                <p className="text-gray-600 dark:text-gray-300">
                  Dive deep into Snapchat's unique advertising ecosystem. Learn to create engaging AR experiences,
                  master advanced targeting techniques, and optimize campaigns for maximum ROI on the platform that
                  reaches 75% of Gen Z and Millennials.
                </p>
              </CardContent>
            </Card>

            {/* What You'll Learn */}
            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <TrendingUp className="h-5 w-5 mr-2 text-green-500" />
                  What You'll Learn
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {[
                    "Snapchat Ads Manager mastery and campaign setup",
                    "Creative formats and AR Lens development",
                    "Advanced targeting and audience optimization",
                    "Vertical video creation and best practices",
                    "Performance tracking and analytics",
                    "Gen Z marketing strategies and trends",
                    "Campaign scaling and budget optimization",
                    "Cross-platform integration techniques",
                  ].map((item, index) => (
                    <li key={index} className="flex items-start">
                      <CheckCircle className="h-4 w-4 mr-2 mt-0.5 text-green-500 flex-shrink-0" />
                      <span className="text-sm">{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* Course Modules */}
            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BarChart3 className="h-5 w-5 mr-2 text-purple-500" />
                  Course Modules
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    {
                      title: "Snapchat Ads Manager Fundamentals",
                      duration: "90 min",
                      icon: <Target className="h-4 w-4" />,
                    },
                    {
                      title: "Creative Formats & AR Lenses",
                      duration: "120 min",
                      icon: <Camera className="h-4 w-4" />,
                    },
                    {
                      title: "Advanced Targeting & Optimization",
                      duration: "100 min",
                      icon: <BarChart3 className="h-4 w-4" />,
                    },
                  ].map((module, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"
                    >
                      <div className="flex items-center">
                        <div className="p-2 bg-yellow-100 dark:bg-yellow-900 rounded-lg mr-3">{module.icon}</div>
                        <div>
                          <h4 className="font-medium text-sm">{module.title}</h4>
                          <p className="text-xs text-gray-500">{module.duration}</p>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        Module {index + 1}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Access Form */}
          <div className="space-y-8">
            <Card className="card-hover border-yellow-200 dark:border-yellow-800">
              <CardHeader className="bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20">
                <CardTitle className="flex items-center">
                  <Lock className="h-5 w-5 mr-2 text-yellow-500" />
                  Course Access
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <form onSubmit={handlePinSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="pin" className="block text-sm font-medium mb-2">
                      Enter 5-Digit Access PIN
                    </label>
                    <Input
                      id="pin"
                      type="text"
                      value={pin}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, "").slice(0, 5)
                        setPin(value)
                        setError("")
                      }}
                      placeholder="11223 or 22334"
                      className="text-center text-lg tracking-widest"
                      maxLength={5}
                    />
                    {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
                  </div>
                  <Button
                    type="submit"
                    disabled={pin.length !== 5 || isValidating}
                    className="w-full bg-gradient-to-r from-yellow-500 to-orange-600 hover:from-yellow-600 hover:to-orange-700 btn-hover"
                  >
                    {isValidating ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Validating...
                      </>
                    ) : (
                      <>
                        Access Course
                        <ArrowRight className="h-4 w-4 ml-2" />
                      </>
                    )}
                  </Button>
                </form>
                <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                  <p className="text-xs text-yellow-600 dark:text-yellow-400">
                    💡 This is a premium course. Enter your access PIN to unlock all modules and resources.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Course Features */}
            <Card className="card-hover">
              <CardHeader>
                <CardTitle>Course Features</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { icon: <BookOpen className="h-4 w-4" />, text: "3 Advanced Modules" },
                    { icon: <Award className="h-4 w-4" />, text: "Completion Certificate" },
                    { icon: <Camera className="h-4 w-4" />, text: "AR Lens Training" },
                    { icon: <TrendingUp className="h-4 w-4" />, text: "Gen Z Strategies" },
                  ].map((feature, index) => (
                    <div key={index} className="flex items-center p-2">
                      <div className="p-2 bg-gray-100 dark:bg-gray-800 rounded-lg mr-2">{feature.icon}</div>
                      <span className="text-xs">{feature.text}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Testimonial */}
            <Card className="card-hover bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20">
              <CardContent className="p-6">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 bg-gradient-to-r from-yellow-500 to-orange-600 rounded-full flex items-center justify-center">
                      <Sparkles className="h-6 w-6 text-white" />
                    </div>
                  </div>
                  <div>
                    <p className="text-sm italic mb-2">
                      "The AR Lens creation module was game-changing! Our brand engagement increased by 400% after
                      implementing the advanced Snapchat strategies from this course."
                    </p>
                    <p className="text-xs font-medium">- Social Media Manager</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
