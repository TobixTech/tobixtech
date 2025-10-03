import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Clock, Users, Award, Target, TrendingUp, DollarSign, BarChart } from "lucide-react"
import { PaystackPayment } from "@/components/paystack-payment"

export const metadata: Metadata = {
  title: "Google Ads Mastery Course - Tobix Tech",
  description: "Master Google Ads and drive targeted traffic to your business with our comprehensive course.",
}

export default function GoogleAdsMasteryPage() {
  const features = [
    {
      icon: Target,
      title: "Campaign Setup",
      description: "Learn to create and structure effective Google Ads campaigns from scratch",
    },
    {
      icon: TrendingUp,
      title: "Optimization Strategies",
      description: "Master advanced techniques to improve ROI and campaign performance",
    },
    {
      icon: DollarSign,
      title: "Budget Management",
      description: "Learn to maximize results while minimizing ad spend effectively",
    },
    {
      icon: BarChart,
      title: "Analytics & Reporting",
      description: "Track, analyze, and report on campaign performance like a pro",
    },
  ]

  const modules = [
    {
      title: "Introduction to Google Ads",
      duration: "2 hours",
      lessons: 8,
      topics: ["Google Ads Overview", "Account Setup", "Campaign Types", "Auction System"],
    },
    {
      title: "Search Campaigns Mastery",
      duration: "3 hours",
      lessons: 12,
      topics: ["Keyword Research", "Ad Copywriting", "Bid Strategies", "Quality Score"],
    },
    {
      title: "Display & Video Advertising",
      duration: "2.5 hours",
      lessons: 10,
      topics: ["Display Networks", "Responsive Ads", "YouTube Ads", "Remarketing"],
    },
    {
      title: "Shopping & App Campaigns",
      duration: "2 hours",
      lessons: 8,
      topics: ["Product Feed Setup", "Shopping Ads", "App Promotion", "Universal Campaigns"],
    },
    {
      title: "Advanced Optimization",
      duration: "3 hours",
      lessons: 14,
      topics: ["Conversion Tracking", "Attribution Models", "A/B Testing", "Automated Bidding"],
    },
    {
      title: "Analytics & Reporting",
      duration: "2 hours",
      lessons: 9,
      topics: ["Google Analytics Integration", "Custom Reports", "Data Studio", "Performance Analysis"],
    },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      <div className="container mx-auto px-4 py-8">
        {/* Back Button */}
        <Link href="/courses">
          <Button variant="ghost" className="mb-6 group">
            <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
            Back to Courses
          </Button>
        </Link>

        {/* Hero Section */}
        <div className="grid lg:grid-cols-2 gap-8 mb-12">
          <div className="space-y-6">
            <div className="space-y-4">
              <Badge className="mb-2">Digital Marketing</Badge>
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight">Google Ads Mastery Course</h1>
              <p className="text-xl text-muted-foreground">
                Master the art of Google Ads and drive targeted traffic to grow your business with proven strategies and
                techniques.
              </p>
            </div>

            {/* Course Stats */}
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 rounded-lg bg-card border">
                <Clock className="h-6 w-6 mx-auto mb-2 text-primary" />
                <div className="text-2xl font-bold">14.5</div>
                <div className="text-sm text-muted-foreground">Hours</div>
              </div>
              <div className="text-center p-4 rounded-lg bg-card border">
                <Users className="h-6 w-6 mx-auto mb-2 text-primary" />
                <div className="text-2xl font-bold">61</div>
                <div className="text-sm text-muted-foreground">Lessons</div>
              </div>
              <div className="text-center p-4 rounded-lg bg-card border">
                <Award className="h-6 w-6 mx-auto mb-2 text-primary" />
                <div className="text-2xl font-bold">Pro</div>
                <div className="text-sm text-muted-foreground">Level</div>
              </div>
            </div>

            {/* CTA */}
            <Card className="border-primary/50 bg-gradient-to-br from-primary/5 to-primary/10">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Course Price</p>
                    <p className="text-3xl font-bold">₦15,000</p>
                  </div>
                  <Badge variant="secondary" className="text-lg px-4 py-2">
                    Best Seller
                  </Badge>
                </div>
                <PaystackPayment amount={15000} courseName="Google Ads Mastery" pin="11223" />
                <p className="text-sm text-muted-foreground mt-4 text-center">Lifetime access • Certificate included</p>
              </CardContent>
            </Card>
          </div>

          {/* Feature Cards */}
          <div className="grid gap-4">
            {features.map((feature, index) => (
              <Card key={index} className="card-hover">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="rounded-lg bg-primary/10 p-3">
                      <feature.icon className="h-6 w-6 text-primary" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold mb-2">{feature.title}</h3>
                      <p className="text-sm text-muted-foreground">{feature.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Course Modules */}
        <div className="mb-12">
          <h2 className="text-3xl font-bold mb-6">Course Curriculum</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {modules.map((module, index) => (
              <Card key={index} className="card-hover">
                <CardHeader>
                  <div className="flex items-start justify-between mb-2">
                    <Badge variant="outline">Module {index + 1}</Badge>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {module.duration}
                      </span>
                      <span>{module.lessons} lessons</span>
                    </div>
                  </div>
                  <CardTitle className="text-xl">{module.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {module.topics.map((topic, topicIndex) => (
                      <div key={topicIndex} className="flex items-center gap-2 text-sm">
                        <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                        <span>{topic}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* What You'll Learn */}
        <Card className="mb-12">
          <CardHeader>
            <CardTitle className="text-2xl">What You'll Learn</CardTitle>
            <CardDescription>By the end of this course, you'll be able to:</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              {[
                "Set up and manage Google Ads campaigns from scratch",
                "Conduct effective keyword research and analysis",
                "Write compelling ad copy that converts",
                "Optimize campaigns for maximum ROI",
                "Understand and improve Quality Score",
                "Use advanced bidding strategies effectively",
                "Create and manage Shopping and Display campaigns",
                "Implement conversion tracking and analytics",
                "Build remarketing campaigns to re-engage visitors",
                "Generate comprehensive performance reports",
                "Scale campaigns profitably",
                "Stay updated with Google Ads best practices",
              ].map((item, index) => (
                <div key={index} className="flex items-start gap-3">
                  <div className="rounded-full bg-primary/10 p-1 mt-0.5">
                    <Award className="h-4 w-4 text-primary" />
                  </div>
                  <span className="text-sm">{item}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Final CTA */}
        <Card className="border-primary bg-gradient-to-br from-primary/10 to-primary/5">
          <CardContent className="p-8 text-center">
            <h2 className="text-3xl font-bold mb-4">Ready to Master Google Ads?</h2>
            <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
              Join thousands of students who have transformed their digital marketing careers. Start learning today and
              see real results in your campaigns.
            </p>
            <PaystackPayment amount={15000} courseName="Google Ads Mastery" pin="11223" />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
