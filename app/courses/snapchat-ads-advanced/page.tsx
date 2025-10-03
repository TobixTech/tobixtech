import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Clock, Users, Award, Zap, Target, Video, TrendingUp } from "lucide-react"
import { PaystackPayment } from "@/components/paystack-payment"

export const metadata: Metadata = {
  title: "Snapchat Ads Advanced Course - Tobix Tech",
  description: "Master Snapchat advertising and engage Gen Z and Millennials with innovative ad strategies.",
}

export default function SnapchatAdsAdvancedPage() {
  const features = [
    {
      icon: Video,
      title: "Story Ads Mastery",
      description: "Create engaging full-screen vertical video ads that capture attention",
    },
    {
      icon: Target,
      title: "Youth Targeting",
      description: "Reach Gen Z and Millennials with precision targeting strategies",
    },
    {
      icon: Zap,
      title: "AR Lenses",
      description: "Leverage augmented reality for immersive brand experiences",
    },
    {
      icon: TrendingUp,
      title: "Campaign Scaling",
      description: "Scale your Snapchat campaigns for maximum impact and ROI",
    },
  ]

  const modules = [
    {
      title: "Snapchat Advertising Basics",
      duration: "1.5 hours",
      lessons: 7,
      topics: ["Platform Overview", "Ad Manager Setup", "Ad Formats", "Audience Demographics"],
    },
    {
      title: "Creating Engaging Content",
      duration: "2.5 hours",
      lessons: 11,
      topics: ["Vertical Video Best Practices", "Story Ads", "Collection Ads", "Dynamic Ads"],
    },
    {
      title: "Advanced Targeting",
      duration: "2 hours",
      lessons: 9,
      topics: ["Snap Pixel", "Lookalike Audiences", "Custom Audiences", "Geo-Targeting"],
    },
    {
      title: "AR Lens Creation",
      duration: "3 hours",
      lessons: 12,
      topics: ["Lens Studio Basics", "Interactive Lenses", "Brand Filters", "User Engagement"],
    },
    {
      title: "Campaign Optimization",
      duration: "2.5 hours",
      lessons: 10,
      topics: ["Bid Strategies", "Budget Management", "A/B Testing", "Performance Analysis"],
    },
    {
      title: "Measurement & Analytics",
      duration: "2 hours",
      lessons: 8,
      topics: ["Snap Analytics", "Conversion Tracking", "ROI Measurement", "Reporting"],
    },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-b from-yellow-50 via-white to-yellow-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-900">
      <div className="container mx-auto px-4 py-8">
        <Link href="/courses">
          <Button variant="ghost" className="mb-6 group hover:bg-yellow-100 dark:hover:bg-gray-800">
            <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
            Back to Courses
          </Button>
        </Link>

        <div className="grid lg:grid-cols-2 gap-8 mb-12">
          <div className="space-y-6">
            <div className="space-y-4">
              <Badge className="mb-2 bg-yellow-400 text-black hover:bg-yellow-500">Social Media Marketing</Badge>
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight bg-gradient-to-r from-yellow-600 to-yellow-400 bg-clip-text text-transparent">
                Snapchat Ads Advanced Course
              </h1>
              <p className="text-xl text-muted-foreground">
                Master Snapchat advertising and engage the younger generation with creative, immersive ad campaigns.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 rounded-lg bg-yellow-50 dark:bg-gray-800 border-2 border-yellow-300 dark:border-yellow-600">
                <Clock className="h-6 w-6 mx-auto mb-2 text-yellow-600 dark:text-yellow-400" />
                <div className="text-2xl font-bold">13.5</div>
                <div className="text-sm text-muted-foreground">Hours</div>
              </div>
              <div className="text-center p-4 rounded-lg bg-yellow-50 dark:bg-gray-800 border-2 border-yellow-300 dark:border-yellow-600">
                <Users className="h-6 w-6 mx-auto mb-2 text-yellow-600 dark:text-yellow-400" />
                <div className="text-2xl font-bold">57</div>
                <div className="text-sm text-muted-foreground">Lessons</div>
              </div>
              <div className="text-center p-4 rounded-lg bg-yellow-50 dark:bg-gray-800 border-2 border-yellow-300 dark:border-yellow-600">
                <Award className="h-6 w-6 mx-auto mb-2 text-yellow-600 dark:text-yellow-400" />
                <div className="text-2xl font-bold">Advanced</div>
                <div className="text-sm text-muted-foreground">Level</div>
              </div>
            </div>

            <Card className="border-2 border-yellow-400 bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-gray-800 dark:to-gray-900">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Course Price</p>
                    <p className="text-3xl font-bold text-yellow-600 dark:text-yellow-400">₦18,000</p>
                  </div>
                  <Badge className="text-lg px-4 py-2 bg-yellow-400 text-black hover:bg-yellow-500">Trending</Badge>
                </div>
                <PaystackPayment amount={18000} courseName="Snapchat Ads Advanced" pin="11223" />
                <p className="text-sm text-muted-foreground mt-4 text-center">Lifetime access • Certificate included</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4">
            {features.map((feature, index) => (
              <Card
                key={index}
                className="card-hover border-yellow-200 dark:border-gray-700 hover:border-yellow-400 dark:hover:border-yellow-600 transition-all"
              >
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="rounded-lg bg-yellow-100 dark:bg-yellow-900/20 p-3">
                      <feature.icon className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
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
              <Card key={index} className="card-hover border-yellow-200 dark:border-gray-700">
                <CardHeader>
                  <div className="flex items-start justify-between mb-2">
                    <Badge variant="outline" className="border-yellow-400 text-yellow-600 dark:text-yellow-400">
                      Module {index + 1}
                    </Badge>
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
                        <div className="h-1.5 w-1.5 rounded-full bg-yellow-500" />
                        <span>{topic}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <Card className="border-2 border-yellow-400 bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-gray-800 dark:to-gray-900">
          <CardContent className="p-8 text-center">
            <h2 className="text-3xl font-bold mb-4 bg-gradient-to-r from-yellow-600 to-yellow-400 bg-clip-text text-transparent">
              Ready to Master Snapchat Ads?
            </h2>
            <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
              Join the elite group of marketers who are crushing it with Snapchat advertising and connecting with the
              next generation.
            </p>
            <PaystackPayment amount={18000} courseName="Snapchat Ads Advanced" pin="11223" />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
