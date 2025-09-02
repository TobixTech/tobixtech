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
  Music,
  Video,
} from "lucide-react"

export default function TikTokAdsMasteryPage() {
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
        body: JSON.stringify({ pin, courseId: "tiktok-ads-mastery" }),
      })

      const data = await response.json()

      if (data.success) {
        // Set access cookie
        document.cookie = `course-access=tiktok-ads-mastery; path=/; max-age=86400`
        router.push("/courses/tiktok-ads-mastery/content")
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
          <Badge className="mb-4 bg-gradient-to-r from-pink-500 to-purple-600 text-white">
            <Music className="w-3 h-3 mr-1" />
            Mastery Course
          </Badge>
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">
            TikTok Ads Mastery
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-6">
            Master TikTok advertising with viral content creation, advanced targeting, and optimization strategies for
            maximum engagement
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Course Info */}
          <div className="space-y-8">
            {/* Course Overview */}
            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BookOpen className="h-5 w-5 mr-2 text-pink-500" />
                  Course Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center">
                    <Clock className="h-4 w-4 mr-2 text-gray-500" />
                    <span className="text-sm">4+ Hours</span>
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
                  Learn to create viral TikTok ads that resonate with Gen Z audiences. Master the art of short-form
                  video advertising, advanced targeting techniques, and optimization strategies to maximize your TikTok
                  advertising ROI.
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
                    "TikTok Ads Manager setup and navigation",
                    "Viral content creation and video optimization",
                    "Advanced targeting and audience strategies",
                    "Campaign optimization and scaling techniques",
                    "TikTok Shop integration and e-commerce ads",
                    "Influencer collaboration and partnerships",
                    "Performance tracking and analytics",
                    "Trend identification and leveraging strategies",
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
                    { title: "TikTok Ads Fundamentals", duration: "80 min", icon: <Target className="h-4 w-4" /> },
                    { title: "Viral Content Creation", duration: "90 min", icon: <Video className="h-4 w-4" /> },
                    {
                      title: "Advanced Targeting & Optimization",
                      duration: "70 min",
                      icon: <BarChart3 className="h-4 w-4" />,
                    },
                  ].map((module, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"
                    >
                      <div className="flex items-center">
                        <div className="p-2 bg-pink-100 dark:bg-pink-900 rounded-lg mr-3">{module.icon}</div>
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
            <Card className="card-hover border-pink-200 dark:border-pink-800">
              <CardHeader className="bg-gradient-to-r from-pink-50 to-purple-50 dark:from-pink-900/20 dark:to-purple-900/20">
                <CardTitle className="flex items-center">
                  <Lock className="h-5 w-5 mr-2 text-pink-500" />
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
                    className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 btn-hover"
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
                <div className="mt-4 p-3 bg-pink-50 dark:bg-pink-900/20 rounded-lg">
                  <p className="text-xs text-pink-600 dark:text-pink-400">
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
                    { icon: <BookOpen className="h-4 w-4" />, text: "3 Comprehensive Modules" },
                    { icon: <Award className="h-4 w-4" />, text: "Completion Certificate" },
                    { icon: <Video className="h-4 w-4" />, text: "Video Creation Guide" },
                    { icon: <TrendingUp className="h-4 w-4" />, text: "Viral Strategies" },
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
            <Card className="card-hover bg-gradient-to-r from-pink-50 to-purple-50 dark:from-pink-900/20 dark:to-purple-900/20">
              <CardContent className="p-6">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 bg-gradient-to-r from-pink-500 to-purple-600 rounded-full flex items-center justify-center">
                      <Music className="h-6 w-6 text-white" />
                    </div>
                  </div>
                  <div>
                    <p className="text-sm italic mb-2">
                      "This TikTok course taught me how to create content that actually converts. My client's TikTok ads
                      now generate 5x more leads than before!"
                    </p>
                    <p className="text-xs font-medium">- Digital Marketing Agency Owner</p>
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
