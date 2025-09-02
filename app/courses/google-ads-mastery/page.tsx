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
  Zap,
  ArrowRight,
  Lock,
  Loader2,
} from "lucide-react"

export default function GoogleAdsMasteryPage() {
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
        body: JSON.stringify({ pin, courseId: "google-ads-mastery" }),
      })

      const data = await response.json()

      if (data.success) {
        // Set access cookie
        document.cookie = `course-access=google-ads-mastery; path=/; max-age=86400`
        router.push("/courses/google-ads-mastery/content")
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
          <Badge className="mb-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white">
            <Target className="w-3 h-3 mr-1" />
            Advanced Course
          </Badge>
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Google Ads Complete Mastery
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-6">
            Master Google Ads with comprehensive training on Search, Display, YouTube, Shopping, and advanced
            optimization strategies
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Course Info */}
          <div className="space-y-8">
            {/* Course Overview */}
            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BookOpen className="h-5 w-5 mr-2 text-blue-500" />
                  Course Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center">
                    <Clock className="h-4 w-4 mr-2 text-gray-500" />
                    <span className="text-sm">8+ Hours</span>
                  </div>
                  <div className="flex items-center">
                    <Users className="h-4 w-4 mr-2 text-gray-500" />
                    <span className="text-sm">All Levels</span>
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
                  This comprehensive course covers everything from Google Ads basics to advanced optimization
                  techniques. Learn to create, manage, and optimize campaigns across all Google Ads platforms including
                  Search, Display, YouTube, and Shopping ads.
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
                    "Complete Google Ads account setup and navigation",
                    "Search and Display campaign creation and optimization",
                    "YouTube advertising strategies and video ad creation",
                    "Google Shopping ads and product feed optimization",
                    "Advanced bidding strategies and automation",
                    "Comprehensive analytics and performance tracking",
                    "ROI optimization and scaling techniques",
                    "Advanced audience targeting and remarketing",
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
                      title: "Google Ads Account Setup & Basics",
                      duration: "90 min",
                      icon: <Target className="h-4 w-4" />,
                    },
                    { title: "Search & Display Campaigns", duration: "120 min", icon: <Zap className="h-4 w-4" /> },
                    { title: "YouTube & Shopping Ads", duration: "100 min", icon: <Star className="h-4 w-4" /> },
                    {
                      title: "Advanced Optimization Strategies",
                      duration: "110 min",
                      icon: <TrendingUp className="h-4 w-4" />,
                    },
                    {
                      title: "Analytics & Performance Tracking",
                      duration: "80 min",
                      icon: <BarChart3 className="h-4 w-4" />,
                    },
                  ].map((module, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"
                    >
                      <div className="flex items-center">
                        <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg mr-3">{module.icon}</div>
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
            <Card className="card-hover border-blue-200 dark:border-blue-800">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20">
                <CardTitle className="flex items-center">
                  <Lock className="h-5 w-5 mr-2 text-blue-500" />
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
                    className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 btn-hover"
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
                <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <p className="text-xs text-blue-600 dark:text-blue-400">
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
                    { icon: <BookOpen className="h-4 w-4" />, text: "5 Comprehensive Modules" },
                    { icon: <Award className="h-4 w-4" />, text: "Completion Certificate" },
                    { icon: <Users className="h-4 w-4" />, text: "Expert Instruction" },
                    { icon: <TrendingUp className="h-4 w-4" />, text: "Real-World Examples" },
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
            <Card className="card-hover bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20">
              <CardContent className="p-6">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                      <Star className="h-6 w-6 text-white" />
                    </div>
                  </div>
                  <div>
                    <p className="text-sm italic mb-2">
                      "This Google Ads course transformed my digital marketing skills. The comprehensive coverage of all
                      ad types and advanced strategies helped me increase ROI by 300%."
                    </p>
                    <p className="text-xs font-medium">- Digital Marketing Professional</p>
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
