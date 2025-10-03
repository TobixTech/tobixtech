"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Lock, CheckCircle, GraduationCap, Clock, Zap, Camera, DollarSign } from "lucide-react"
import { PaystackPayment } from "@/components/paystack-payment"
import { CourseContentWithAI } from "@/components/course-content-with-ai"

export default function SnapchatAdsAdvancedPage() {
  const router = useRouter()
  const [pin, setPin] = useState("")
  const [error, setError] = useState("")
  const [isValidating, setIsValidating] = useState(false)
  const [hasAccess, setHasAccess] = useState(false)

  useEffect(() => {
    const checkAccess = () => {
      const cookies = document.cookie.split(";")
      const accessCookie = cookies.find(
        (cookie) => cookie.trim().startsWith("course-access=") && cookie.includes("snapchat-ads-advanced"),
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
          courseId: "snapchat-ads-advanced",
        }),
      })

      const data = await response.json()

      if (data.valid) {
        document.cookie = `course-access=snapchat-ads-advanced; path=/; max-age=2592000`
        setHasAccess(true)
        router.push("/courses/snapchat-ads-advanced/content")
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
    document.cookie = `course-access=snapchat-ads-advanced; path=/; max-age=2592000`
  }

  if (hasAccess) {
    router.push("/courses/snapchat-ads-advanced/content")
    return null
  }

  return (
    <CourseContentWithAI>
      <div className="min-h-screen bg-gradient-to-br from-yellow-50 via-orange-50 to-yellow-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 py-8 px-4 md:px-12 lg:px-24">
        <div className="max-w-4xl mx-auto">
          {/* Course Header */}
          <div className="text-center mb-12">
            <Badge className="mb-4 bg-gradient-to-r from-yellow-400 to-orange-500 text-white shadow-lg">
              👻 AR Advertising
            </Badge>
            <h1 className="text-5xl md:text-6xl font-bold mb-4 bg-gradient-to-r from-yellow-500 via-orange-500 to-yellow-600 bg-clip-text text-transparent drop-shadow-sm">
              Snapchat Ads Advanced
            </h1>
            <p className="text-xl text-slate-700 dark:text-slate-300 mb-8">
              Master AR lenses, filters, and next-gen advertising on Snapchat
            </p>

            {/* Course Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm p-4 rounded-xl border-2 border-yellow-200 dark:border-yellow-800 shadow-lg">
                <Clock className="h-6 w-6 text-yellow-600 dark:text-yellow-400 mx-auto mb-2" />
                <p className="font-semibold text-slate-900 dark:text-white">35+ Hours</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">AR Content</p>
              </div>
              <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm p-4 rounded-xl border-2 border-orange-200 dark:border-orange-800 shadow-lg">
                <Camera className="h-6 w-6 text-orange-600 dark:text-orange-400 mx-auto mb-2" />
                <p className="font-semibold text-slate-900 dark:text-white">AR Lenses</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Creation</p>
              </div>
              <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm p-4 rounded-xl border-2 border-yellow-200 dark:border-yellow-800 shadow-lg">
                <Zap className="h-6 w-6 text-yellow-600 dark:text-yellow-400 mx-auto mb-2" />
                <p className="font-semibold text-slate-900 dark:text-white">Gen Z Focus</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Strategies</p>
              </div>
              <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm p-4 rounded-xl border-2 border-orange-200 dark:border-orange-800 shadow-lg">
                <GraduationCap className="h-6 w-6 text-orange-600 dark:text-orange-400 mx-auto mb-2" />
                <p className="font-semibold text-slate-900 dark:text-white">Certificate</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Verified</p>
              </div>
            </div>
          </div>

          {/* Access Card with beautiful design */}
          <Card className="shadow-2xl border-4 border-yellow-300 dark:border-yellow-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
            <CardHeader className="bg-gradient-to-r from-yellow-400 via-orange-500 to-yellow-500 text-white rounded-t-lg p-6">
              <CardTitle className="flex items-center text-2xl">
                <Lock className="h-7 w-7 mr-3" />
                Unlock Advanced AR Advertising
              </CardTitle>
            </CardHeader>
            <CardContent className="p-8">
              {/* What You'll Master */}
              <div className="mb-8">
                <h3 className="text-2xl font-bold mb-4 text-slate-900 dark:text-white">What You'll Master:</h3>
                <div className="grid md:grid-cols-2 gap-3">
                  {[
                    "AR Lens creation with Lens Studio",
                    "Snapchat Ads Manager mastery",
                    "Advanced targeting strategies",
                    "Story Ads & Collection Ads",
                    "Snap Pixel implementation",
                    "Dynamic Product Ads",
                    "Campaign optimization techniques",
                    "AR filter best practices",
                    "Gen Z audience engagement",
                    "Performance analytics",
                  ].map((item, index) => (
                    <div key={index} className="flex items-start bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-lg">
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
                    className="flex-1 text-center text-2xl tracking-widest bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-2 border-yellow-300 dark:border-yellow-700 focus:border-orange-500 dark:focus:border-orange-500"
                    required
                  />
                  <Button
                    type="submit"
                    disabled={isValidating || pin.length !== 5}
                    className="px-8 bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-white font-semibold shadow-lg"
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
              <div className="pt-6 border-t-2 border-yellow-200 dark:border-yellow-800">
                <p className="text-center text-slate-600 dark:text-slate-400 mb-4 font-medium">Don't have a PIN?</p>
                <PaystackPayment
                  courseId="snapchat-ads-advanced"
                  courseName="Snapchat Ads Advanced"
                  amount={24000}
                  onSuccess={handlePaymentSuccess}
                />
              </div>

              {/* Course Price */}
              <div className="mt-6 text-center">
                <div className="inline-flex items-center gap-2 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 px-8 py-4 rounded-2xl border-2 border-green-200 dark:border-green-800 shadow-lg">
                  <DollarSign className="h-6 w-6 text-green-600 dark:text-green-400" />
                  <span className="text-3xl font-bold text-green-600 dark:text-green-400">₦24,000</span>
                  <span className="text-sm text-slate-600 dark:text-slate-400 ml-2">One-time payment</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Course Features */}
          <div className="grid md:grid-cols-3 gap-6 mt-12">
            <Card className="text-center p-6 hover:shadow-xl transition-all hover:scale-105 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border-2 border-yellow-200 dark:border-yellow-800">
              <div className="bg-gradient-to-br from-yellow-400 to-orange-500 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                <Camera className="h-8 w-8 text-white" />
              </div>
              <h3 className="font-bold text-lg mb-2 text-slate-900 dark:text-white">AR Lens Creation</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Master Lens Studio and create engaging AR experiences
              </p>
            </Card>
            <Card className="text-center p-6 hover:shadow-xl transition-all hover:scale-105 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border-2 border-orange-200 dark:border-orange-800">
              <div className="bg-gradient-to-br from-orange-400 to-yellow-500 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                <Zap className="h-8 w-8 text-white" />
              </div>
              <h3 className="font-bold text-lg mb-2 text-slate-900 dark:text-white">Gen Z Marketing</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">Learn to capture Gen Z audience attention</p>
            </Card>
            <Card className="text-center p-6 hover:shadow-xl transition-all hover:scale-105 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border-2 border-yellow-200 dark:border-yellow-800">
              <div className="bg-gradient-to-br from-yellow-400 to-orange-500 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                <GraduationCap className="h-8 w-8 text-white" />
              </div>
              <h3 className="font-bold text-lg mb-2 text-slate-900 dark:text-white">Expert Training</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Learn from certified Snapchat advertising experts
              </p>
            </Card>
          </div>
        </div>
      </div>
    </CourseContentWithAI>
  )
}
