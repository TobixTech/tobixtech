import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import {
  Clock,
  Users,
  Star,
  CheckCircle,
  Play,
  Target,
  Video,
  Smartphone,
  TrendingUp,
  Users2,
  BarChart3,
} from "lucide-react"

const courseModules = [
  {
    id: 1,
    title: "Snapchat Ads Manager Fundamentals",
    duration: "2 hours",
    lessons: 7,
    description: "Master the Snapchat advertising ecosystem and platform setup",
    topics: [
      "Snapchat's unique user base and behavior",
      "Ads Manager interface walkthrough",
      "Account setup and verification",
      "Snapchat advertising policies",
    ],
  },
  {
    id: 2,
    title: "Campaign Objectives & Strategy",
    duration: "2.5 hours",
    lessons: 9,
    description: "Choose the right campaign objectives for your marketing goals",
    topics: [
      "Awareness campaigns for brand building",
      "Traffic driving strategies",
      "App install campaigns",
      "Video view optimization",
      "Conversion-focused advertising",
    ],
  },
  {
    id: 3,
    title: "Creative Formats & Best Practices",
    duration: "3 hours",
    lessons: 12,
    description: "Create engaging Snapchat ad creatives that resonate with Gen Z",
    topics: [
      "Single Image and Video Ads",
      "Collection Ads for e-commerce",
      "Story Ads best practices",
      "AR Lens advertising",
      "Creative optimization techniques",
    ],
  },
  {
    id: 4,
    title: "Advanced Targeting Strategies",
    duration: "2.5 hours",
    lessons: 10,
    description: "Reach your ideal audience with Snapchat's unique targeting options",
    topics: [
      "Demographic and geographic targeting",
      "Interest and behavior targeting",
      "Custom audience creation",
      "Lookalike audience strategies",
      "Audience insights and analysis",
    ],
  },
  {
    id: 5,
    title: "Video Advertising Mastery",
    duration: "3 hours",
    lessons: 11,
    description: "Create compelling video content that drives results on Snapchat",
    topics: [
      "Vertical video optimization",
      "Storytelling for short-form content",
      "Video ad specifications",
      "Sound-on vs sound-off strategies",
      "Video performance optimization",
    ],
  },
  {
    id: 6,
    title: "E-commerce & App Marketing",
    duration: "2 hours",
    lessons: 8,
    description: "Drive sales and app downloads through Snapchat advertising",
    topics: [
      "Product catalog setup",
      "Dynamic ads configuration",
      "App install optimization",
      "Conversion tracking setup",
      "Attribution modeling",
    ],
  },
  {
    id: 7,
    title: "AR Lenses & Filters",
    duration: "2.5 hours",
    lessons: 9,
    description: "Leverage augmented reality for immersive brand experiences",
    topics: [
      "Lens Studio basics",
      "Sponsored Lens campaigns",
      "Filter creation strategies",
      "AR campaign optimization",
      "Measuring AR engagement",
    ],
  },
  {
    id: 8,
    title: "Budget Management & Bidding",
    duration: "2 hours",
    lessons: 7,
    description: "Optimize ad spend for maximum return on investment",
    topics: [
      "Bidding strategies overview",
      "Budget allocation methods",
      "Cost optimization techniques",
      "Bid cap vs target cost",
      "Performance monitoring",
    ],
  },
  {
    id: 9,
    title: "Analytics & Performance Tracking",
    duration: "2.5 hours",
    lessons: 10,
    description: "Measure success and optimize campaigns using Snapchat Analytics",
    topics: [
      "Snapchat Ads Manager reporting",
      "Pixel implementation and tracking",
      "Conversion tracking setup",
      "Custom event creation",
      "ROI calculation methods",
    ],
  },
  {
    id: 10,
    title: "Advanced Optimization & Scaling",
    duration: "2 hours",
    lessons: 8,
    description: "Scale successful campaigns and maximize advertising performance",
    topics: [
      "A/B testing frameworks",
      "Campaign scaling strategies",
      "Creative testing methods",
      "Audience expansion tactics",
      "Long-term optimization planning",
    ],
  },
]

export default function SnapchatAdsAdvancedPage() {
  return (
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-7xl mx-auto">
        {/* Hero Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-16">
          <div className="space-y-6">
            <div className="space-y-4">
              <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
                Gen Z Marketing Master Class
              </Badge>
              <h1 className="text-4xl md:text-5xl font-bold leading-tight">
                Snapchat Ads <span className="text-yellow-500">Advanced</span>
              </h1>
              <p className="text-xl text-gray-600 dark:text-gray-300">
                Master Snapchat advertising to reach Gen Z and millennial audiences with engaging, authentic content
                that drives real business results.
              </p>
            </div>

            {/* Course Stats */}
            <div className="flex flex-wrap gap-6">
              <div className="flex items-center space-x-2">
                <Clock className="h-5 w-5 text-gray-500" />
                <span className="text-sm">24+ hours content</span>
              </div>
              <div className="flex items-center space-x-2">
                <Users className="h-5 w-5 text-gray-500" />
                <span className="text-sm">650+ students</span>
              </div>
              <div className="flex items-center space-x-2">
                <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                <span className="text-sm">4.7 rating</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span className="text-sm">Certificate included</span>
              </div>
            </div>

            {/* Platform Features */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Snapchat Features Covered:</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <Video className="h-6 w-6 text-yellow-500" />
                  <span className="font-medium">Video Ads</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <Target className="h-6 w-6 text-red-500" />
                  <span className="font-medium">AR Lenses</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <Smartphone className="h-6 w-6 text-purple-500" />
                  <span className="font-medium">Story Ads</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <BarChart3 className="h-6 w-6 text-blue-500" />
                  <span className="font-medium">Analytics</span>
                </div>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Button asChild size="lg" className="btn-hover bg-yellow-500 hover:bg-yellow-600">
                <Link href="/courses/snapchat-ads-advanced">Access Course - PIN: 1111</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="btn-hover bg-transparent">
                <Link href="/courses/snapchat-ads-advanced/preview">
                  <Play className="mr-2 h-4 w-4" />
                  Preview Course
                </Link>
              </Button>
            </div>
          </div>

          {/* Course Preview */}
          <div className="relative">
            <Card className="overflow-hidden shadow-2xl">
              <div className="aspect-video bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center">
                <div className="text-center text-white">
                  <Play className="h-16 w-16 mx-auto mb-4 opacity-80" />
                  <h3 className="text-xl font-semibold mb-2">Course Preview</h3>
                  <p className="text-sm opacity-90">Master Snapchat's unique advertising platform</p>
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* Course Curriculum */}
        <div className="mb-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">
              Complete <span className="text-yellow-500">Curriculum</span>
            </h2>
            <p className="text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              10 comprehensive modules covering Snapchat advertising from fundamentals to advanced AR campaigns.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {courseModules.map((module) => (
              <Card key={module.id} className="card-hover border-0 shadow-lg">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-yellow-100 dark:bg-yellow-900 rounded-full flex items-center justify-center">
                        <span className="text-sm font-bold text-yellow-600 dark:text-yellow-400">{module.id}</span>
                      </div>
                      <div>
                        <CardTitle className="text-lg">{module.title}</CardTitle>
                        <div className="flex items-center space-x-4 text-sm text-gray-500 mt-1">
                          <span>{module.duration}</span>
                          <span>{module.lessons} lessons</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 dark:text-gray-300 mb-4">{module.description}</p>
                  <div className="space-y-2">
                    <h4 className="font-semibold text-sm">Topics covered:</h4>
                    <ul className="space-y-1">
                      {module.topics.map((topic, topicIndex) => (
                        <li key={topicIndex} className="flex items-center text-sm text-gray-600 dark:text-gray-300">
                          <CheckCircle className="h-3 w-3 text-yellow-500 mr-2 flex-shrink-0" />
                          {topic}
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* What You'll Learn */}
        <div className="mb-16">
          <Card className="bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-slate-800 dark:to-slate-700 border-0">
            <CardContent className="p-8">
              <h2 className="text-3xl font-bold text-center mb-8">
                What You'll <span className="text-yellow-500">Master</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  {
                    icon: Video,
                    title: "Vertical Video Mastery",
                    description: "Create engaging vertical video content optimized for mobile viewing",
                  },
                  {
                    icon: Target,
                    title: "AR Lens Creation",
                    description: "Build immersive augmented reality experiences that engage users",
                  },
                  {
                    icon: Smartphone,
                    title: "Mobile-First Strategy",
                    description: "Develop campaigns specifically designed for mobile-first audiences",
                  },
                  {
                    icon: TrendingUp,
                    title: "Gen Z Marketing",
                    description: "Understand and effectively market to Generation Z consumers",
                  },
                  {
                    icon: Users2,
                    title: "Community Building",
                    description: "Build authentic connections with younger demographics",
                  },
                  {
                    icon: BarChart3,
                    title: "Performance Analysis",
                    description: "Track and optimize campaigns using Snapchat's advanced analytics",
                  },
                ].map((skill, index) => (
                  <div key={index} className="text-center">
                    <div className="w-12 h-12 bg-white dark:bg-slate-600 rounded-lg flex items-center justify-center mx-auto mb-4 shadow-md">
                      <skill.icon className="h-6 w-6 text-yellow-500" />
                    </div>
                    <h3 className="font-semibold mb-2">{skill.title}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-300">{skill.description}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Final CTA */}
        <div className="text-center">
          <Card className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white border-0">
            <CardContent className="p-8">
              <h2 className="text-3xl font-bold mb-4">Ready to Master Snapchat Advertising?</h2>
              <p className="text-xl mb-6 opacity-90">
                Join 650+ students who have mastered Gen Z marketing on Snapchat
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button asChild size="lg" variant="secondary" className="btn-hover">
                  <Link href="/courses/snapchat-ads-advanced">Access Course - PIN: 1111</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
