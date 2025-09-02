"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Clock, Users, Star, Award, Lock, CheckCircle, Play, TrendingUp, Target, Video, BarChart3 } from "lucide-react"

export default function TikTokAdsMasteryPage() {
  const [pin, setPin] = useState("")
  const [isValidating, setIsValidating] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsValidating(true)
    setError("")

    try {
      const response = await fetch("/api/validate-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin,
          courseId: "tiktok-ads-mastery",
        }),
      })

      const data = await response.json()

      if (data.valid) {
        router.push("/courses/tiktok-ads-mastery/content")
      } else {
        setError("Invalid PIN. Please try again.")
      }
    } catch (error) {
      setError("Something went wrong. Please try again.")
    } finally {
      setIsValidating(false)
    }
  }

  return (
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-6xl mx-auto">
        {/* Course Header */}
        <div className="text-center mb-12">
          <Badge className="mb-4 bg-gradient-to-r from-pink-500 to-purple-600 text-white">Premium Course</Badge>
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">
            TikTok Ads Mastery
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-6">
            Master TikTok advertising and reach Gen Z audiences with viral, engaging campaigns that drive real results.
          </p>
          <div className="flex justify-center mb-8">
            <div className="bg-gradient-to-r from-pink-500 to-purple-600 text-white px-6 py-2 rounded-full font-semibold text-lg">
              $89 Premium Course
            </div>
          </div>
        </div>

        {/* Course Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="text-center p-4 bg-gradient-to-br from-pink-50 to-pink-100 dark:from-pink-900/20 dark:to-pink-800/20 rounded-lg">
            <Clock className="h-8 w-8 mx-auto mb-2 text-pink-500" />
            <p className="text-sm text-gray-600 dark:text-gray-300">Duration</p>
            <p className="font-semibold">10 weeks</p>
          </div>
          <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-lg">
            <Users className="h-8 w-8 mx-auto mb-2 text-purple-500" />
            <p className="text-sm text-gray-600 dark:text-gray-300">Students</p>
            <p className="font-semibold">2,100+</p>
          </div>
          <div className="text-center p-4 bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-yellow-900/20 dark:to-yellow-800/20 rounded-lg">
            <Star className="h-8 w-8 mx-auto mb-2 text-yellow-500" />
            <p className="text-sm text-gray-600 dark:text-gray-300">Rating</p>
            <p className="font-semibold">4.9/5</p>
          </div>
          <div className="text-center p-4 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-lg">
            <Award className="h-8 w-8 mx-auto mb-2 text-green-500" />
            <p className="text-sm text-gray-600 dark:text-gray-300">Certificate</p>
            <p className="font-semibold">Included</p>
          </div>
        </div>

        {/* Course Features */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <Card className="text-center p-6 bg-gradient-to-br from-pink-50 to-pink-100 dark:from-pink-900/20 dark:to-pink-800/20 border-pink-200 dark:border-pink-700">
            <TrendingUp className="h-12 w-12 mx-auto mb-4 text-pink-500" />
            <h3 className="font-semibold mb-2 text-pink-700 dark:text-pink-300">Viral Content Strategy</h3>
            <p className="text-sm text-pink-600 dark:text-pink-400">
              Learn to create content that goes viral and drives massive engagement
            </p>
          </Card>
          <Card className="text-center p-6 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 border-purple-200 dark:border-purple-700">
            <Target className="h-12 w-12 mx-auto mb-4 text-purple-500" />
            <h3 className="font-semibold mb-2 text-purple-700 dark:text-purple-300">Advanced Targeting</h3>
            <p className="text-sm text-purple-600 dark:text-purple-400">
              Master TikTok's unique targeting options and audience insights
            </p>
          </Card>
          <Card className="text-center p-6 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200 dark:border-blue-700">
            <Video className="h-12 w-12 mx-auto mb-4 text-blue-500" />
            <h3 className="font-semibold mb-2 text-blue-700 dark:text-blue-300">Video Production</h3>
            <p className="text-sm text-blue-600 dark:text-blue-400">
              Create professional TikTok ads that convert and engage
            </p>
          </Card>
          <Card className="text-center p-6 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 border-green-200 dark:border-green-700">
            <BarChart3 className="h-12 w-12 mx-auto mb-4 text-green-500" />
            <h3 className="font-semibold mb-2 text-green-700 dark:text-green-300">Performance Analytics</h3>
            <p className="text-sm text-green-600 dark:text-green-400">
              Track, analyze, and optimize your TikTok ad campaigns
            </p>
          </Card>
        </div>

        {/* What You'll Learn */}
        <Card className="mb-8 bg-gradient-to-br from-gray-50 to-white dark:from-gray-800 dark:to-gray-700">
          <CardHeader>
            <CardTitle className="text-center text-2xl">What You'll Master</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>TikTok Ads Manager setup and navigation</span>
                </div>
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Understanding TikTok's algorithm and user behavior</span>
                </div>
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Creating viral-worthy video content and hooks</span>
                </div>
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Advanced audience targeting and custom audiences</span>
                </div>
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>TikTok Spark Ads and branded content strategies</span>
                </div>
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Campaign optimization and scaling techniques</span>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>TikTok Pixel implementation and conversion tracking</span>
                </div>
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Influencer collaboration and partnership strategies</span>
                </div>
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Creative testing and performance analysis</span>
                </div>
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>ROI optimization and budget management</span>
                </div>
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>TikTok Shop integration and e-commerce strategies</span>
                </div>
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                  <span>Compliance and policy best practices</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* PIN Entry Form */}
        <Card className="max-w-md mx-auto shadow-2xl border-0 bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900">
          <CardHeader className="text-center bg-gradient-to-r from-pink-500/10 to-purple-500/10 rounded-t-lg">
            <div className="relative">
              <Lock className="h-12 w-12 mx-auto mb-4 text-pink-500" />
              <div className="absolute -top-1 -right-8">
                <div className="w-6 h-6 bg-gradient-to-r from-pink-500 to-purple-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-xs font-bold">!</span>
                </div>
              </div>
            </div>
            <CardTitle className="bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">
              Enter Course PIN
            </CardTitle>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              This is a premium course. Please enter your PIN to access the comprehensive TikTok advertising content.
            </p>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div className="relative">
                <Input
                  type="password"
                  placeholder="Enter your course PIN"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  disabled={isValidating}
                  className="pl-4 pr-12 h-12 border-2 border-gray-200 dark:border-gray-600 focus:border-pink-500 dark:focus:border-pink-400 rounded-lg"
                />
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
              </div>
              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                  <p className="text-sm text-red-600 dark:text-red-400 flex items-center">
                    <span className="w-4 h-4 bg-red-500 rounded-full mr-2 flex-shrink-0"></span>
                    {error}
                  </p>
                </div>
              )}
              <Button
                type="submit"
                className="w-full h-12 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-semibold rounded-lg shadow-lg transition-all duration-200 transform hover:scale-105"
                disabled={isValidating || !pin}
              >
                {isValidating ? (
                  <div className="flex items-center">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    Validating...
                  </div>
                ) : (
                  <div className="flex items-center">
                    <Play className="w-4 h-4 mr-2" />
                    Access TikTok Ads Mastery
                  </div>
                )}
              </Button>
            </form>
            <div className="mt-4 text-center">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Need help? Contact our support team for assistance.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Course Modules Preview */}
        <div className="mt-12">
          <h2 className="text-2xl font-bold text-center mb-8">Course Modules</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="bg-gradient-to-br from-pink-50 to-pink-100 dark:from-pink-900/20 dark:to-pink-800/20 border-pink-200 dark:border-pink-700">
              <CardContent className="p-6">
                <div className="text-center">
                  <div className="w-12 h-12 bg-gradient-to-r from-pink-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-white font-bold">1</span>
                  </div>
                  <h3 className="font-semibold mb-2 text-pink-700 dark:text-pink-300">TikTok Ads Fundamentals</h3>
                  <p className="text-sm text-pink-600 dark:text-pink-400">
                    Master the basics of TikTok advertising and platform setup
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 border-purple-200 dark:border-purple-700">
              <CardContent className="p-6">
                <div className="text-center">
                  <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-white font-bold">2</span>
                  </div>
                  <h3 className="font-semibold mb-2 text-purple-700 dark:text-purple-300">Viral Content Creation</h3>
                  <p className="text-sm text-purple-600 dark:text-purple-400">
                    Create engaging videos that capture attention and drive action
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200 dark:border-blue-700">
              <CardContent className="p-6">
                <div className="text-center">
                  <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-white font-bold">3</span>
                  </div>
                  <h3 className="font-semibold mb-2 text-blue-700 dark:text-blue-300">Advanced Optimization</h3>
                  <p className="text-sm text-blue-600 dark:text-blue-400">
                    Scale campaigns and maximize ROI with advanced strategies
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Testimonials */}
        <div className="mt-12 text-center">
          <h2 className="text-2xl font-bold mb-8">What Students Say</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-6">
              <CardContent className="p-0">
                <div className="flex items-center mb-4">
                  <div className="flex text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                </div>
                <p className="text-gray-600 dark:text-gray-300 mb-4">
                  "This course completely transformed my understanding of TikTok advertising. The viral content
                  strategies alone paid for the course!"
                </p>
                <p className="font-semibold">- Sarah M., Digital Marketer</p>
              </CardContent>
            </Card>
            <Card className="p-6">
              <CardContent className="p-0">
                <div className="flex items-center mb-4">
                  <div className="flex text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                </div>
                <p className="text-gray-600 dark:text-gray-300 mb-4">
                  "Incredible depth and practical insights. I'm now running successful TikTok campaigns for multiple
                  clients."
                </p>
                <p className="font-semibold">- Mike R., Agency Owner</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
