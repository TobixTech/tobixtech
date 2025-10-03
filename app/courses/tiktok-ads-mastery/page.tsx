"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Lock, CheckCircle, GraduationCap, Clock, Target, TrendingUp, DollarSign } from "lucide-react"
import { PaystackPayment } from "@/components/paystack-payment"
import { CourseContentWithAI } from "@/components/course-content-with-ai"

export default function TikTokAdsMasteryPage() {
  const router = useRouter()
  const [pin, setPin] = useState("")
  const [error, setError] = useState("")
  const [isValidating, setIsValidating] = useState(false)
  const [hasAccess, setHasAccess] = useState(false)

  useEffect(() => {
    const checkAccess = () => {
      const cookies = document.cookie.split(";")
      const accessCookie = cookies.find(
        (cookie) => cookie.trim().startsWith("course-access=") && cookie.includes("tiktok-ads-mastery"),
      )
      if (accessCookie) {
        setHasAccess(true)
      }
    }
    checkAccess()
  }, [])

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsValidating(true)

    try {
      const response = await fetch("/api/validate-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin: pin,
          courseId: "tiktok-ads-mastery",
        }),
      })

      const data = await response.json()

      if (data.valid) {
        document.cookie = `course-access=tiktok-ads-mastery; path=/; max-age=2592000`
        setHasAccess(true)
        router.push("/courses/tiktok-ads-mastery/content")
      } else {
        setError("Invalid PIN. Please check and try again.")
      }
    } catch (error) {
      setError("An error occurred. Please try again.")
    } finally {
      setIsValidating(false)
    }
  }

  const handlePaymentSuccess = (pin: string) => {
    setPin(pin)
    setHasAccess(true)
    document.cookie = `course-access=tiktok-ads-mastery; path=/; max-age=2592000`
  }

  if (hasAccess) {
    router.push("/courses/tiktok-ads-mastery/content")
    return null
  }

  return (
    <CourseContentWithAI>
      <div className="min-h-screen py-8 px-4 md:px-12 lg:px-24 bg-gradient-to-br from-pink-50 via-purple-50 to-pink-100 dark:from-slate-950 dark:via-purple-950 dark:to-slate-950">
        <div className="max-w-4xl mx-auto">
          {/* Course Header */}
          <div className="text-center mb-12">
            <Badge className="mb-4 bg-gradient-to-r from-pink-500 via-purple-500 to-pink-600 text-white shadow-lg animate-pulse">
              🎵 Viral Marketing
            </Badge>
            <h1 className="text-5xl md:text-6xl font-bold mb-4 bg-gradient-to-r from-pink-600 via-purple-600 to-pink-700 bg-clip-text text-transparent">
              TikTok Ads Mastery
            </h1>
            <p className="text-xl text-slate-700 dark:text-slate-300 mb-8">
              Master viral content creation and TikTok advertising strategies
            </p>

            {/* Course Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm p-4 rounded-xl border border-pink-200 dark:border-pink-800 shadow-lg">
                <Clock className="h-6 w-6 text-pink-500 mx-auto mb-2" />
                <p className="font-semibold text-slate-900 dark:text-white">45+ Hours</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Content</p>
              </div>
              <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm p-4 rounded-xl border border-purple-200 dark:border-purple-800 shadow-lg">
                <Target className="h-6 w-6 text-purple-500 mx-auto mb-2" />
                <p className="font-semibold text-slate-900 dark:text-white">3 Modules</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Advanced</p>
              </div>
              <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm p-4 rounded-xl border border-pink-200 dark:border-pink-800 shadow-lg">
                <TrendingUp className="h-6 w-6 text-pink-500 mx-auto mb-2" />
                <p className="font-semibold text-slate-900 dark:text-white">Viral Focus</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Content</p>
              </div>
              <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm p-4 rounded-xl border border-purple-200 dark:border-purple-800 shadow-lg">
                <GraduationCap className="h-6 w-6 text-purple-500 mx-auto mb-2" />
                <p className="font-semibold text-slate-900 dark:text-white">Certificate</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Included</p>
              </div>
            </div>
          </div>

          {/* Access Card */}
          <Card className="shadow-2xl border-2 border-pink-300 dark:border-pink-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
            <CardHeader className="bg-gradient-to-r from-pink-500 via-purple-500 to-pink-600 text-white rounded-t-lg">
              <CardTitle className="flex items-center text-2xl">
                <Lock className="h-6 w-6 mr-2" />
                Unlock Viral Marketing Secrets
              </CardTitle>
            </CardHeader>
            <CardContent className="p-8">
              {/* What You'll Learn */}
              <div className="mb-8">
                <h3 className="text-xl font-semibold mb-4 text-slate-900 dark:text-white">What You'll Master:</h3>
                <div className="grid md:grid-cols-2 gap-3">
                  {[
                    "TikTok Ads Manager setup",
                    "Viral content creation strategies",
                    "TikTok algorithm understanding",
                    "In-Feed Ads optimization",
                    "Spark Ads mastery",
                    "Branded Effects & Hashtags",
                    "TikTok Pixel implementation",
                    "Target audience identification",
                    "Creative best practices",
                    "Performance analytics",
                  ].map((item, index) => (
                    <div key={index} className="flex items-start">
                      <CheckCircle className="h-5 w-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
                      <span className="text-slate-800 dark:text-slate-200">{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* PIN Input Form */}
              <form onSubmit={handlePinSubmit} className="mb-6">
                <label className="block text-sm font-medium mb-2 text-slate-900 dark:text-white">
                  Enter Course PIN:
                </label>
                <div className="flex gap-3">
                  <Input
                    type="password"
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="•••••"
                    maxLength={5}
                    className="flex-1 text-center text-2xl tracking-widest bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-pink-300 dark:border-pink-700"
                    required
                  />
                  <Button
                    type="submit"
                    disabled={isValidating || pin.length !== 5}
                    className="px-8 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700"
                  >
                    {isValidating ? "Validating..." : "Access Course"}
                  </Button>
                </div>
                {error && (
                  <Alert variant="destructive" className="mt-3">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
              </form>

              {/* Payment Option */}
              <div className="pt-6 border-t border-slate-200 dark:border-slate-700">
                <p className="text-center text-slate-600 dark:text-slate-400 mb-4">Don't have a PIN?</p>
                <PaystackPayment
                  courseId="tiktok-ads-mastery"
                  courseName="TikTok Ads Mastery"
                  amount={26000}
                  onSuccess={handlePaymentSuccess}
                />
              </div>

              {/* Course Price */}
              <div className="mt-6 text-center">
                <div className="inline-flex items-center gap-2 bg-green-50 dark:bg-green-900/20 px-6 py-3 rounded-full border border-green-200 dark:border-green-800 shadow-lg">
                  <DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />
                  <span className="text-2xl font-bold text-green-600 dark:text-green-400">₦26,000</span>
                  <span className="text-sm text-slate-600 dark:text-slate-400">One-time payment</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Course Features */}
          <div className="grid md:grid-cols-3 gap-6 mt-12">
            <Card className="text-center p-6 hover:shadow-lg transition-shadow bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-pink-200 dark:border-pink-800">
              <div className="bg-gradient-to-br from-pink-500 to-purple-500 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                <Target className="h-8 w-8 text-white" />
              </div>
              <h3 className="font-semibold mb-2 text-slate-900 dark:text-white">Viral Strategies</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Learn how to create content that goes viral on TikTok
              </p>
            </Card>
            <Card className="text-center p-6 hover:shadow-lg transition-shadow bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-purple-200 dark:border-purple-800">
              <div className="bg-gradient-to-br from-purple-500 to-pink-500 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                <TrendingUp className="h-8 w-8 text-white" />
              </div>
              <h3 className="font-semibold mb-2 text-slate-900 dark:text-white">Algorithm Mastery</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">Understand and leverage TikTok's algorithm</p>
            </Card>
            <Card className="text-center p-6 hover:shadow-lg transition-shadow bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-pink-200 dark:border-pink-800">
              <div className="bg-gradient-to-br from-pink-500 to-purple-500 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                <GraduationCap className="h-8 w-8 text-white" />
              </div>
              <h3 className="font-semibold mb-2 text-slate-900 dark:text-white">Expert Guidance</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">Learn from TikTok advertising professionals</p>
            </Card>
          </div>
        </div>
      </div>
    </CourseContentWithAI>
  )
}
