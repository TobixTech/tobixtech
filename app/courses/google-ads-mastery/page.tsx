import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import Link from "next/link"
import {
  Clock,
  Users,
  Star,
  CheckCircle,
  Play,
  Download,
  Target,
  Search,
  Youtube,
  ShoppingBag,
  Smartphone,
  BarChart3,
  Zap,
} from "lucide-react"

const courseModules = [
  {
    id: 1,
    title: "Google Ads Fundamentals & Account Setup",
    duration: "2 hours",
    lessons: 8,
    description: "Master the basics of Google Ads and set up your account for success",
    topics: [
      "Google Ads ecosystem overview",
      "Account structure best practices",
      "Billing and payment setup",
      "Google Ads policies and compliance",
    ],
  },
  {
    id: 2,
    title: "Google Search Ads Mastery",
    duration: "3 hours",
    lessons: 12,
    description: "Create high-converting search campaigns that dominate the SERPs",
    topics: [
      "Keyword research and match types",
      "Ad copy writing and extensions",
      "Bidding strategies and optimization",
      "Quality Score improvement",
      "Negative keyword management",
    ],
  },
  {
    id: 3,
    title: "Google Display Network Advertising",
    duration: "2.5 hours",
    lessons: 10,
    description: "Reach millions of websites with compelling display advertisements",
    topics: [
      "Display campaign types and targeting",
      "Responsive display ads creation",
      "Audience targeting strategies",
      "Placement optimization",
      "Creative best practices",
    ],
  },
  {
    id: 4,
    title: "YouTube Advertising Excellence",
    duration: "3 hours",
    lessons: 11,
    description: "Master video advertising on the world's second-largest search engine",
    topics: [
      "YouTube ad formats (TrueView, Bumper, etc.)",
      "Video ad creation and optimization",
      "YouTube audience targeting",
      "Campaign optimization strategies",
      "YouTube Analytics integration",
    ],
  },
  {
    id: 5,
    title: "Google Shopping Ads & E-commerce",
    duration: "2.5 hours",
    lessons: 9,
    description: "Drive sales with product listings and shopping campaigns",
    topics: [
      "Google Merchant Center setup",
      "Product feed optimization",
      "Shopping campaign structure",
      "Smart Shopping campaigns",
      "Performance monitoring and optimization",
    ],
  },
  {
    id: 6,
    title: "Google App Campaigns",
    duration: "2 hours",
    lessons: 7,
    description: "Promote mobile apps across Google's entire network",
    topics: [
      "App campaign setup and configuration",
      "Creative asset optimization",
      "Audience targeting for apps",
      "Conversion tracking setup",
      "Performance analysis and scaling",
    ],
  },
  {
    id: 7,
    title: "Performance Max Campaigns",
    duration: "2.5 hours",
    lessons: 8,
    description: "Leverage Google's AI-powered campaign type for maximum reach",
    topics: [
      "Performance Max campaign structure",
      "Asset group optimization",
      "Audience signals and targeting",
      "Budget and bidding strategies",
      "Performance analysis and insights",
    ],
  },
  {
    id: 8,
    title: "Google Analytics 4 & Conversion Tracking",
    duration: "3 hours",
    lessons: 10,
    description: "Master measurement and attribution across all Google platforms",
    topics: [
      "GA4 setup and configuration",
      "Conversion tracking implementation",
      "Attribution modeling",
      "Custom audiences and remarketing",
      "Advanced reporting and insights",
    ],
  },
  {
    id: 9,
    title: "Advanced Optimization & Automation",
    duration: "2.5 hours",
    lessons: 9,
    description: "Implement advanced strategies and automation for maximum ROI",
    topics: [
      "Automated bidding strategies",
      "Smart campaigns optimization",
      "Scripts and automation tools",
      "Advanced audience targeting",
      "Cross-campaign optimization",
    ],
  },
  {
    id: 10,
    title: "Campaign Analysis & Scaling",
    duration: "2 hours",
    lessons: 8,
    description: "Analyze performance and scale successful campaigns profitably",
    topics: [
      "Performance analysis frameworks",
      "ROI and ROAS optimization",
      "Budget scaling strategies",
      "A/B testing methodologies",
      "Long-term campaign management",
    ],
  },
]

export default function GoogleAdsMasteryPage() {
  return (
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-7xl mx-auto">
        {/* Hero Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-16">
          <div className="space-y-6">
            <div className="space-y-4">
              <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                Most Popular Course
              </Badge>
              <h1 className="text-4xl md:text-5xl font-bold leading-tight">
                Google Ads Complete <span className="text-green-500">Mastery</span>
              </h1>
              <p className="text-xl text-gray-600 dark:text-gray-300">
                Master all Google advertising platforms in one comprehensive course. From Search and Display to YouTube,
                Shopping, and App campaigns - become a Google Ads expert.
              </p>
            </div>

            {/* Course Stats */}
            <div className="flex flex-wrap gap-6">
              <div className="flex items-center space-x-2">
                <Clock className="h-5 w-5 text-gray-500" />
                <span className="text-sm">25+ hours content</span>
              </div>
              <div className="flex items-center space-x-2">
                <Users className="h-5 w-5 text-gray-500" />
                <span className="text-sm">2,100+ students</span>
              </div>
              <div className="flex items-center space-x-2">
                <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                <span className="text-sm">4.9 rating</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span className="text-sm">Certificate included</span>
              </div>
            </div>

            {/* Platform Coverage */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Google Platforms Covered:</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <Search className="h-6 w-6 text-blue-500" />
                  <span className="font-medium">Search Ads</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <Target className="h-6 w-6 text-green-500" />
                  <span className="font-medium">Display Network</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <Youtube className="h-6 w-6 text-red-500" />
                  <span className="font-medium">YouTube Ads</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <ShoppingBag className="h-6 w-6 text-purple-500" />
                  <span className="font-medium">Shopping Ads</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <Smartphone className="h-6 w-6 text-orange-500" />
                  <span className="font-medium">App Campaigns</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <Zap className="h-6 w-6 text-yellow-500" />
                  <span className="font-medium">Performance Max</span>
                </div>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Button asChild size="lg" className="btn-hover bg-green-500 hover:bg-green-600">
                <Link href="/courses/google-ads-mastery/enroll">Enroll Now - $199</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="btn-hover bg-transparent">
                <Link href="/courses/google-ads-mastery/preview">
                  <Play className="mr-2 h-4 w-4" />
                  Preview Course
                </Link>
              </Button>
            </div>
          </div>

          {/* Course Preview */}
          <div className="relative">
            <Card className="overflow-hidden shadow-2xl">
              <div className="aspect-video bg-gradient-to-br from-green-400 to-blue-500 flex items-center justify-center">
                <div className="text-center text-white">
                  <Play className="h-16 w-16 mx-auto mb-4 opacity-80" />
                  <h3 className="text-xl font-semibold mb-2">Course Preview</h3>
                  <p className="text-sm opacity-90">See what you'll learn in this comprehensive course</p>
                </div>
              </div>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 dark:text-gray-300">Course Progress</span>
                    <span className="text-sm font-medium">0% Complete</span>
                  </div>
                  <Progress value={0} className="h-2" />
                  <div className="text-center">
                    <Button asChild className="w-full">
                      <Link href="/courses/google-ads-mastery/content">Start Learning</Link>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Course Curriculum */}
        <div className="mb-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">
              Complete <span className="text-green-500">Curriculum</span>
            </h2>
            <p className="text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              10 comprehensive modules covering every aspect of Google Ads, from basics to advanced optimization
              strategies.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {courseModules.map((module, index) => (
              <Card key={module.id} className="card-hover border-0 shadow-lg">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                        <span className="text-sm font-bold text-green-600 dark:text-green-400">{module.id}</span>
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
                          <CheckCircle className="h-3 w-3 text-green-500 mr-2 flex-shrink-0" />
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
          <Card className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-slate-800 dark:to-slate-700 border-0">
            <CardContent className="p-8">
              <h2 className="text-3xl font-bold text-center mb-8">
                What You'll <span className="text-green-500">Master</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  {
                    icon: Search,
                    title: "Search Campaign Mastery",
                    description: "Create high-converting search ads that dominate Google's search results",
                  },
                  {
                    icon: Target,
                    title: "Display Advertising",
                    description: "Reach millions of websites with compelling visual advertisements",
                  },
                  {
                    icon: Youtube,
                    title: "YouTube Video Ads",
                    description: "Master video advertising on the world's largest video platform",
                  },
                  {
                    icon: ShoppingBag,
                    title: "E-commerce Shopping Ads",
                    description: "Drive sales with product listings and shopping campaigns",
                  },
                  {
                    icon: Smartphone,
                    title: "Mobile App Promotion",
                    description: "Promote mobile apps across Google's entire advertising network",
                  },
                  {
                    icon: BarChart3,
                    title: "Advanced Analytics",
                    description: "Track, measure, and optimize campaigns for maximum ROI",
                  },
                ].map((skill, index) => (
                  <div key={index} className="text-center">
                    <div className="w-12 h-12 bg-white dark:bg-slate-600 rounded-lg flex items-center justify-center mx-auto mb-4 shadow-md">
                      <skill.icon className="h-6 w-6 text-green-500" />
                    </div>
                    <h3 className="font-semibold mb-2">{skill.title}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-300">{skill.description}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Instructor & Resources */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16">
          <Card className="card-hover border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Users className="h-5 w-5 mr-2" />
                Your Instructor
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-start space-x-4">
                <img src="/placeholder-user.jpg" alt="Ikeh Dominion" className="w-16 h-16 rounded-full object-cover" />
                <div>
                  <h3 className="font-semibold text-lg">Ikeh Dominion</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">
                    Google Ads Certified Expert & Digital Marketing Specialist
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    With over 5 years of experience managing millions in ad spend across Google's platforms, Ikeh has
                    helped hundreds of businesses achieve their advertising goals.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card-hover border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Download className="h-5 w-5 mr-2" />
                Course Resources
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <span className="text-sm font-medium">Google Ads Templates</span>
                  <Badge variant="secondary">PDF</Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <span className="text-sm font-medium">Campaign Checklists</span>
                  <Badge variant="secondary">PDF</Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <span className="text-sm font-medium">Keyword Research Tools</span>
                  <Badge variant="secondary">Excel</Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <span className="text-sm font-medium">ROI Calculator</span>
                  <Badge variant="secondary">Excel</Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <span className="text-sm font-medium">Video Transcripts</span>
                  <Badge variant="secondary">PDF</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Final CTA */}
        <div className="text-center">
          <Card className="bg-gradient-to-r from-green-500 to-blue-500 text-white border-0">
            <CardContent className="p-8">
              <h2 className="text-3xl font-bold mb-4">Ready to Master Google Ads?</h2>
              <p className="text-xl mb-6 opacity-90">
                Join 2,100+ students who have transformed their advertising results
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button asChild size="lg" variant="secondary" className="btn-hover">
                  <Link href="/courses/google-ads-mastery/enroll">Enroll Now - $199</Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="btn-hover border-white text-white hover:bg-white hover:text-green-600 bg-transparent"
                >
                  <Link href="/contact">Have Questions?</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
