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

export default function PinterestAdsProPage() {
  const router = useRouter()
  const [pin, setPin] = useState("")
  const [error, setError] = useState("")
  const [isValidating, setIsValidating] = useState(false)
  const [hasAccess, setHasAccess] = useState(false)

  useEffect(() => {
    const checkAccess = () => {
      const cookies = document.cookie.split(";")
      const accessCookie = cookies.find(
        (cookie) => cookie.trim().startsWith("course-access=") && cookie.includes("pinterest-ads-pro"),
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
          courseId: "pinterest-ads-pro",
        }),
      })

      const data = await response.json()

      if (data.valid) {
        document.cookie = `course-access=pinterest-ads-pro; path=/; max-age=2592000`
        setHasAccess(true)
        router.push("/courses/pinterest-ads-pro/content")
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
    document.cookie = `course-access=pinterest-ads-pro; path=/; max-age=2592000`
  }

  if (hasAccess) {
    router.push("/courses/pinterest-ads-pro/content")
    return null
  }

  return (
    <CourseContentWithAI>
      <div className="min-h-screen py-8 px-4 md:px-12 lg:px-24">
        <div className="max-w-4xl mx-auto">
          {/* Course Header */}
          <div className="text-center mb-12">
            <Badge className="mb-4 bg-gradient-to-r from-red-500 to-pink-500 text-white">📌 Visual Marketing</Badge>
            <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent">
              Pinterest Ads Professional
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              Master Pinterest advertising and visual marketing strategies
            </p>

            {/* Course Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-card p-4 rounded-lg border border-border">
                <Clock className="h-6 w-6 text-red-500 mx-auto mb-2" />
                <p className="font-semibold text-foreground">30+ Hours</p>
                <p className="text-sm text-muted-foreground">Content</p>
              </div>
              <div className="bg-card p-4 rounded-lg border border-border">
                <Target className="h-6 w-6 text-pink-500 mx-auto mb-2" />
                <p className="font-semibold text-foreground">4 Modules</p>
                <p className="text-sm text-muted-foreground">Comprehensive</p>
              </div>
              <div className="bg-card p-4 rounded-lg border border-border">
                <TrendingUp className="h-6 w-6 text-red-500 mx-auto mb-2" />
                <p className="font-semibold text-foreground">Visual Focus</p>
                <p className="text-sm text-muted-foreground">Creative</p>
              </div>
              <div className="bg-card p-4 rounded-lg border border-border">
                <GraduationCap className="h-6 w-6 text-pink-500 mx-auto mb-2" />
                <p className="font-semibold text-foreground">Certificate</p>
                <p className="text-sm text-muted-foreground">Included</p>
              </div>
            </div>
          </div>

          {/* Access Card */}
          <Card className="shadow-xl border-2 border-pink-200 dark:border-pink-800">
            <CardHeader className="bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-t-lg">
              <CardTitle className="flex items-center text-2xl">
                <Lock className="h-6 w-6 mr-2" />
                Unlock Course Access
              </CardTitle>
            </CardHeader>
            <CardContent className="p-8">
              {/* What You'll Learn */}
              <div className="mb-8">
                <h3 className="text-xl font-semibold mb-4 text-foreground">What You'll Master:</h3>
                <div className="grid md:grid-cols-2 gap-3">
                  {[
                    "Pinterest Business account setup",
                    "Pin creation & design strategies",
                    "Shopping Ads campaigns",
                    "Audience targeting techniques",
                    "Pinterest SEO optimization",
                    "Visual content strategy",
                    "Campaign analytics & tracking",
                    "Rich Pins implementation",
                    "Seasonal campaign planning",
                    "E-commerce integration",
                  ].map((item, index) => (
                    <div key={index} className="flex items-start">
                      <CheckCircle className="h-5 w-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
                      <span className="text-foreground">{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* PIN Input Form */}
              <form onSubmit={handlePinSubmit} className="mb-6">
                <label className="block text-sm font-medium mb-2 text-foreground">Enter Course PIN:</label>
                <div className="flex gap-3">
                  <Input
                    type="password"
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="•••••"
                    maxLength={5}
                    className="flex-1 text-center text-2xl tracking-widest bg-background text-foreground border-pink-300 dark:border-pink-700"
                    required
                  />
                  <Button
                    type="submit"
                    disabled={isValidating || pin.length !== 5}
                    className="px-8 bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600"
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
              <div className="pt-6 border-t border-border">
                <p className="text-center text-muted-foreground mb-4">Don't have a PIN?</p>
                <PaystackPayment
                  courseId="pinterest-ads-pro"
                  courseName="Pinterest Ads Professional"
                  amount={22000}
                  onSuccess={handlePaymentSuccess}
                />
              </div>

              {/* Course Price */}
              <div className="mt-6 text-center">
                <div className="inline-flex items-center gap-2 bg-green-50 dark:bg-green-900/20 px-6 py-3 rounded-full">
                  <DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />
                  <span className="text-2xl font-bold text-green-600 dark:text-green-400">₦22,000</span>
                  <span className="text-sm text-muted-foreground">One-time payment</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Course Features */}
          <div className="grid md:grid-cols-3 gap-6 mt-12">
            <Card className="text-center p-6 hover:shadow-lg transition-shadow">
              <div className="bg-red-100 dark:bg-red-900/20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Target className="h-8 w-8 text-red-600 dark:text-red-400" />
              </div>
              <h3 className="font-semibold mb-2 text-foreground">Visual Marketing</h3>
              <p className="text-sm text-muted-foreground">Master the art of visual storytelling on Pinterest</p>
            </Card>
            <Card className="text-center p-6 hover:shadow-lg transition-shadow">
              <div className="bg-pink-100 dark:bg-pink-900/20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="h-8 w-8 text-pink-600 dark:text-pink-400" />
              </div>
              <h3 className="font-semibold mb-2 text-foreground">Shopping Success</h3>
              <p className="text-sm text-muted-foreground">Drive sales with Pinterest Shopping Ads</p>
            </Card>
            <Card className="text-center p-6 hover:shadow-lg transition-shadow">
              <div className="bg-red-100 dark:bg-red-900/20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <GraduationCap className="h-8 w-8 text-red-600 dark:text-red-400" />
              </div>
              <h3 className="font-semibold mb-2 text-foreground">Expert Guidance</h3>
              <p className="text-sm text-muted-foreground">Learn from Pinterest advertising experts</p>
            </Card>
          </div>
        </div>
      </div>
    </CourseContentWithAI>
  )
}
