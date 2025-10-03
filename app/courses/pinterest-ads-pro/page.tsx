import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Clock, Users, Award, ImageIcon, TrendingUp, ShoppingBag, Target } from "lucide-react"
import { PaystackPayment } from "@/components/paystack-payment"

export const metadata: Metadata = {
  title: "Pinterest Ads Pro Course - Tobix Tech",
  description: "Master Pinterest advertising and reach your target audience with visual content marketing.",
}

export default function PinterestAdsProPage() {
  const features = [
    {
      icon: ImageIcon,
      title: "Visual Marketing",
      description: "Create stunning pins that capture attention and drive engagement",
    },
    {
      icon: Target,
      title: "Audience Targeting",
      description: "Reach the right people at the right time with precise targeting",
    },
    {
      icon: ShoppingBag,
      title: "Shopping Campaigns",
      description: "Turn pins into sales with effective shopping ad strategies",
    },
    {
      icon: TrendingUp,
      title: "Growth Strategies",
      description: "Scale your Pinterest presence and maximize campaign ROI",
    },
  ]

  const modules = [
    {
      title: "Pinterest Marketing Fundamentals",
      duration: "2 hours",
      lessons: 8,
      topics: ["Platform Overview", "Business Account Setup", "Pinterest Algorithm", "Pin Types"],
    },
    {
      title: "Creating Effective Pins",
      duration: "2.5 hours",
      lessons: 10,
      topics: ["Design Principles", "Pin Templates", "Rich Pins", "Video Pins"],
    },
    {
      title: "Pinterest Ads Setup",
      duration: "2 hours",
      lessons: 9,
      topics: ["Campaign Structure", "Ad Formats", "Bidding Options", "Budget Management"],
    },
    {
      title: "Advanced Targeting",
      duration: "2.5 hours",
      lessons: 11,
      topics: ["Interest Targeting", "Keyword Targeting", "Audience Building", "Retargeting"],
    },
    {
      title: "E-commerce on Pinterest",
      duration: "3 hours",
      lessons: 13,
      topics: ["Product Catalogs", "Shopping Ads", "Checkout Integration", "Conversion Tracking"],
    },
    {
      title: "Analytics & Optimization",
      duration: "2 hours",
      lessons: 10,
      topics: ["Pinterest Analytics", "Performance Metrics", "A/B Testing", "ROI Optimization"],
    },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      <div className="container mx-auto px-4 py-8">
        <Link href="/courses">
          <Button variant="ghost" className="mb-6 group">
            <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
            Back to Courses
          </Button>
        </Link>

        <div className="grid lg:grid-cols-2 gap-8 mb-12">
          <div className="space-y-6">
            <div className="space-y-4">
              <Badge className="mb-2">Visual Marketing</Badge>
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight">Pinterest Ads Pro Course</h1>
              <p className="text-xl text-muted-foreground">
                Master Pinterest advertising and turn visual inspiration into conversions with proven strategies.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 rounded-lg bg-card border">
                <Clock className="h-6 w-6 mx-auto mb-2 text-primary" />
                <div className="text-2xl font-bold">14</div>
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

            <Card className="border-primary/50 bg-gradient-to-br from-primary/5 to-primary/10">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Course Price</p>
                    <p className="text-3xl font-bold">₦12,000</p>
                  </div>
                  <Badge variant="secondary" className="text-lg px-4 py-2">
                    Popular
                  </Badge>
                </div>
                <PaystackPayment amount={12000} courseName="Pinterest Ads Pro" pin="11223" />
                <p className="text-sm text-muted-foreground mt-4 text-center">Lifetime access • Certificate included</p>
              </CardContent>
            </Card>
          </div>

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

        <Card className="border-primary bg-gradient-to-br from-primary/10 to-primary/5">
          <CardContent className="p-8 text-center">
            <h2 className="text-3xl font-bold mb-4">Ready to Master Pinterest Ads?</h2>
            <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
              Join our community of successful Pinterest advertisers and start driving results today.
            </p>
            <PaystackPayment amount={12000} courseName="Pinterest Ads Pro" pin="11223" />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
