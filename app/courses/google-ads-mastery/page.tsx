"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { Lock, CheckCircle, Play } from "lucide-react"
import { PaystackPayment } from "@/components/paystack-payment"

const courseData = {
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
}

export default function GoogleAdsCoursePage() {
  const router = useRouter()
  const { toast } = useToast()
  const [pin, setPin] = useState("")
  const [isValidating, setIsValidating] = useState(false)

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
          courseId: "google-ads-mastery",
          pin,
        }),
      })

      const data = await response.json()

      if (data.valid) {
        document.cookie = `course-access=google-ads-mastery-${pin}; path=/; max-age=86400; secure; samesite=strict`

        toast({
          title: "Access Granted!",
          description: "Redirecting to course content...",
        })

        setTimeout(() => {
          router.push(`/courses/google-ads-mastery/content`)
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
          <h1 className="text-4xl md:text-5xl font-bold mb-4 gradient-text">{courseData.title}</h1>
          <p className="text-xl text-foreground/80 mb-6">{courseData.description}</p>
          <Badge
            variant="secondary"
            className="text-lg px-6 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white"
          >
            {courseData.price}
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
                {courseData.modules.map((module, index) => (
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

                <PaystackPayment
                  courseTitle={courseData.title}
                  price={courseData.price}
                  onSuccess={handlePaymentSuccess}
                />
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
