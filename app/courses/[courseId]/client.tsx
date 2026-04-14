"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { Lock, CheckCircle, Play, Clock, Star, Users } from "lucide-react"
import { PaystackPayment } from "@/components/paystack-payment"

interface CourseModule {
  id: string
  title: string
  description: string
  duration_minutes: number
  order_index: number
  is_free_preview: boolean
}

interface Course {
  id: string
  title: string
  slug: string
  description: string
  price: number
  duration: string
  level: string
  category: string
  cover_image_url: string
  whatsapp_link: string
  is_published: boolean
  is_featured: boolean
}

interface Props {
  course: Course
  modules: CourseModule[]
}

export default function CourseDetailClient({ course, modules }: Props) {
  const router = useRouter()
  const { toast } = useToast()
  const [pin, setPin] = useState("")
  const [isValidating, setIsValidating] = useState(false)

  const totalMinutes = modules.reduce((sum, m) => sum + (m.duration_minutes || 0), 0)
  const totalHours = Math.floor(totalMinutes / 60)
  const remainingMinutes = totalMinutes % 60

  const handlePinValidation = async () => {
    if (!pin || pin.length !== 5) {
      toast({ title: "Invalid PIN", description: "Please enter a 5-digit PIN", variant: "destructive" })
      return
    }
    setIsValidating(true)
    try {
      const res = await fetch("/api/validate-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId: course.slug, pin }),
      })
      const data = await res.json()
      if (data.valid) {
        document.cookie = `course-access=${course.slug}-${pin}; path=/; max-age=86400; secure; samesite=strict`
        toast({ title: "Access Granted!", description: "Redirecting to course content..." })
        setTimeout(() => router.push(`/courses/${course.slug}/content`), 1000)
      } else {
        toast({ title: "Invalid PIN", description: "The PIN you entered is incorrect.", variant: "destructive" })
      }
    } catch {
      toast({ title: "Error", description: "Something went wrong. Please try again.", variant: "destructive" })
    } finally {
      setIsValidating(false)
    }
  }

  const handlePaymentSuccess = (receivedPin: string) => {
    setPin(receivedPin)
    setTimeout(() => {
      toast({ title: "PIN Ready!", description: "Your PIN has been filled in. Click Validate to continue." })
    }, 500)
  }

  return (
    <div className="min-h-screen bg-[#080d17] text-white pt-20">
      <div className="max-w-5xl mx-auto px-4 py-12">

        {/* Hero */}
        <div className="text-center mb-12">
          {course.is_featured && (
            <div className="flex items-center justify-center gap-1.5 mb-3">
              <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
              <span className="text-yellow-400 text-sm font-medium">Featured Course</span>
            </div>
          )}
          <Badge className="mb-4 bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 text-xs">
            {course.category}
          </Badge>
          <h1 className="text-3xl md:text-5xl font-bold mb-4 text-white leading-tight">{course.title}</h1>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto mb-6 leading-relaxed">{course.description}</p>

          <div className="flex items-center justify-center gap-6 text-sm text-slate-400 flex-wrap">
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-cyan-400" />
              <span>
                {totalHours > 0 ? `${totalHours}h ` : ""}
                {remainingMinutes > 0 ? `${remainingMinutes}m` : ""} total
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Play className="w-4 h-4 text-cyan-400" />
              <span>{modules.length} modules</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-cyan-400" />
              <span>{course.level}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">

          {/* Module List */}
          <div className="lg:col-span-3 space-y-4">
            <h2 className="text-lg font-bold text-white mb-4">Course Curriculum</h2>
            {modules.length > 0 ? (
              <div className="space-y-2">
                {modules.map((mod) => (
                  <div
                    key={mod.id}
                    className="bg-slate-900/60 border border-slate-700/40 rounded-xl p-4 flex items-center gap-4"
                  >
                    <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-400/20 flex items-center justify-center text-cyan-400 text-xs font-bold shrink-0">
                      {mod.order_index}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-white text-sm font-medium">{mod.title}</p>
                        {mod.is_free_preview && (
                          <span className="text-xs bg-green-500/10 text-green-400 border border-green-500/20 px-1.5 py-0.5 rounded-full">
                            Free Preview
                          </span>
                        )}
                      </div>
                      {mod.description && (
                        <p className="text-slate-500 text-xs mt-0.5 line-clamp-1">{mod.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-slate-500 text-xs">{mod.duration_minutes}m</span>
                      {mod.is_free_preview ? (
                        <CheckCircle className="w-4 h-4 text-green-400" />
                      ) : (
                        <Lock className="w-4 h-4 text-slate-600" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500 text-sm">Modules are being added to this course. Check back soon.</p>
            )}
          </div>

          {/* Purchase / Access Panel */}
          <div className="lg:col-span-2">
            <div className="bg-slate-900/80 border border-slate-700/50 rounded-2xl p-6 space-y-5 sticky top-24">

              <div className="text-center pb-4 border-b border-slate-800">
                <p className="text-3xl font-bold text-cyan-400">
                  {course.price === 0 ? "Free" : `₦${course.price.toLocaleString()}`}
                </p>
                {course.price > 0 && (
                  <p className="text-slate-500 text-xs mt-1">One-time payment · Lifetime access</p>
                )}
              </div>

              {course.price > 0 && (
                <PaystackPayment
                  courseTitle={course.title}
                  price={`₦${course.price.toLocaleString()}`}
                  onSuccess={handlePaymentSuccess}
                />
              )}

              <div className="space-y-3">
                <p className="text-slate-400 text-xs text-center">Already have a PIN?</p>
                <div>
                  <label htmlFor="pin" className="block text-slate-400 text-xs mb-1.5">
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
                    className="text-center text-2xl tracking-[0.5em] bg-slate-800 border-slate-700 text-white"
                  />
                </div>
                <Button
                  onClick={handlePinValidation}
                  disabled={isValidating || pin.length !== 5}
                  className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold"
                >
                  {isValidating ? "Validating..." : "Access Course"}
                </Button>
              </div>

              {course.whatsapp_link && (
                <a
                  href={course.whatsapp_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 w-full bg-green-500/10 hover:bg-green-500/20 text-green-400 border border-green-500/20 rounded-xl py-2.5 text-sm font-medium transition-colors"
                >
                  Enroll via WhatsApp
                </a>
              )}

              <div className="space-y-2 pt-2 border-t border-slate-800">
                <p className="text-slate-500 text-xs font-medium uppercase tracking-wider">This course includes:</p>
                {[
                  `${modules.length} structured modules`,
                  totalHours > 0 ? `${totalHours}h ${remainingMinutes}m of content` : `${totalMinutes}m of content`,
                  "Quiz questions per module",
                  "Certificate of completion",
                  "Lifetime access",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="text-slate-400 text-xs">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
