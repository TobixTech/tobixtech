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
  ImageIcon,
  ShoppingCart,
  TrendingUp,
  Users2,
  PieChart,
} from "lucide-react"

const courseModules = [
  {
    id: 1,
    title: "Pinterest Business Foundation",
    duration: "1.5 hours",
    lessons: 6,
    description: "Master Pinterest's unique ecosystem and set up your business account for success",
    topics: [
      "Pinterest vs other social platforms",
      "Business account setup and verification",
      "Pinterest Analytics basics",
      "Content guidelines and best practices",
    ],
  },
  {
    id: 2,
    title: "Pinterest Ads Manager Mastery",
    duration: "2 hours",
    lessons: 8,
    description: "Navigate Pinterest's advertising platform like a pro",
    topics: [
      "Ads Manager interface walkthrough",
      "Campaign structure and organization",
      "Billing and payment setup",
      "Pinterest advertising policies",
      "Account troubleshooting",
    ],
  },
  {
    id: 3,
    title: "Visual Content Creation for Pinterest",
    duration: "2.5 hours",
    lessons: 10,
    description: "Create scroll-stopping Pins that drive engagement and conversions",
    topics: [
      "Pinterest design best practices",
      "Pin dimensions and specifications",
      "Canva for Pinterest design",
      "Video Pin creation strategies",
      "Seasonal content planning",
    ],
  },
  {
    id: 4,
    title: "Pinterest SEO & Keyword Strategy",
    duration: "2 hours",
    lessons: 9,
    description: "Optimize your Pins for maximum discoverability",
    topics: [
      "Pinterest keyword research tools",
      "Pin title and description optimization",
      "Hashtag strategy for Pinterest",
      "Board optimization techniques",
      "Trending topics identification",
    ],
  },
  {
    id: 5,
    title: "Campaign Types & Objectives",
    duration: "3 hours",
    lessons: 12,
    description: "Master all Pinterest advertising campaign types and when to use them",
    topics: [
      "Awareness campaigns setup",
      "Traffic driving campaigns",
      "App install promotions",
      "Video view campaigns",
      "Conversion-focused advertising",
    ],
  },
  {
    id: 6,
    title: "Advanced Targeting Strategies",
    duration: "2.5 hours",
    lessons: 11,
    description: "Reach your ideal audience with Pinterest's powerful targeting options",
    topics: [
      "Interest-based targeting",
      "Keyword targeting strategies",
      "Custom audience creation",
      "Lookalike audiences",
      "Demographic and behavioral targeting",
    ],
  },
  {
    id: 7,
    title: "Shopping Ads & Product Catalogs",
    duration: "2 hours",
    lessons: 8,
    description: "Drive e-commerce sales with Pinterest Shopping features",
    topics: [
      "Product catalog setup",
      "Shopping ads configuration",
      "Product Rich Pins optimization",
      "Dynamic retargeting setup",
      "Shopping campaign optimization",
    ],
  },
  {
    id: 8,
    title: "Budget Management & Bidding",
    duration: "2 hours",
    lessons: 7,
    description: "Optimize your ad spend for maximum return on investment",
    topics: [
      "Bidding strategies comparison",
      "Budget allocation best practices",
      "Cost per click optimization",
      "Lifetime vs daily budgets",
      "Bid adjustments and testing",
    ],
  },
  {
    id: 9,
    title: "Analytics & Performance Tracking",
    duration: "2.5 hours",
    lessons: 10,
    description: "Measure success and optimize campaigns based on data",
    topics: [
      "Pinterest Analytics deep dive",
      "Conversion tracking setup",
      "UTM parameter implementation",
      "Custom reporting creation",
      "ROI calculation methods",
    ],
  },
  {
    id: 10,
    title: "Advanced Optimization & Scaling",
    duration: "2 hours",
    lessons: 8,
    description: "Scale successful campaigns and maximize your Pinterest advertising ROI",
    topics: [
      "A/B testing methodologies",
      "Campaign optimization tactics",
      "Seasonal advertising strategies",
      "Cross-platform integration",
      "Long-term growth planning",
    ],
  },
]

export default function PinterestAdsProPage() {
  return (
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-7xl mx-auto">
        {/* Hero Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-16">
          <div className="space-y-6">
            <div className="space-y-4">
              <Badge className="bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200">
                Visual Marketing Mastery
              </Badge>
              <h1 className="text-4xl md:text-5xl font-bold leading-tight">
                Pinterest Ads <span className="text-pink-500">Professional</span>
              </h1>
              <p className="text-xl text-gray-600 dark:text-gray-300">
                Master Pinterest advertising to drive traffic, increase brand awareness, and boost sales through the
                world's leading visual discovery platform.
              </p>
            </div>

            {/* Course Stats */}
            <div className="flex flex-wrap gap-6">
              <div className="flex items-center space-x-2">
                <Clock className="h-5 w-5 text-gray-500" />
                <span className="text-sm">22+ hours content</span>
              </div>
              <div className="flex items-center space-x-2">
                <Users className="h-5 w-5 text-gray-500" />
                <span className="text-sm">850+ students</span>
              </div>
              <div className="flex items-center space-x-2">
                <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                <span className="text-sm">4.8 rating</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span className="text-sm">Certificate included</span>
              </div>
            </div>

            {/* Platform Features */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Pinterest Features Covered:</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <ImageIcon className="h-6 w-6 text-pink-500" />
                  <span className="font-medium">Pin Creation</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <Target className="h-6 w-6 text-red-500" />
                  <span className="font-medium">Audience Targeting</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <ShoppingCart className="h-6 w-6 text-purple-500" />
                  <span className="font-medium">Shopping Ads</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <PieChart className="h-6 w-6 text-blue-500" />
                  <span className="font-medium">Analytics</span>
                </div>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Button asChild size="lg" className="btn-hover bg-pink-500 hover:bg-pink-600">
                <Link href="/courses/pinterest-ads-pro">Access Course - PIN: 1111</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="btn-hover bg-transparent">
                <Link href="/courses/pinterest-ads-pro/preview">
                  <Play className="mr-2 h-4 w-4" />
                  Preview Course
                </Link>
              </Button>
            </div>
          </div>

          {/* Course Preview */}
          <div className="relative">
            <Card className="overflow-hidden shadow-2xl">
              <div className="aspect-video bg-gradient-to-br from-pink-400 to-red-500 flex items-center justify-center">
                <div className="text-center text-white">
                  <Play className="h-16 w-16 mx-auto mb-4 opacity-80" />
                  <h3 className="text-xl font-semibold mb-2">Course Preview</h3>
                  <p className="text-sm opacity-90">Learn Pinterest advertising from basics to advanced</p>
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* Course Curriculum */}
        <div className="mb-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">
              Complete <span className="text-pink-500">Curriculum</span>
            </h2>
            <p className="text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              10 comprehensive modules covering everything from Pinterest basics to advanced advertising strategies.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {courseModules.map((module) => (
              <Card key={module.id} className="card-hover border-0 shadow-lg">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-pink-100 dark:bg-pink-900 rounded-full flex items-center justify-center">
                        <span className="text-sm font-bold text-pink-600 dark:text-pink-400">{module.id}</span>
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
                          <CheckCircle className="h-3 w-3 text-pink-500 mr-2 flex-shrink-0" />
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
          <Card className="bg-gradient-to-r from-pink-50 to-red-50 dark:from-slate-800 dark:to-slate-700 border-0">
            <CardContent className="p-8">
              <h2 className="text-3xl font-bold text-center mb-8">
                What You'll <span className="text-pink-500">Master</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  {
                    icon: ImageIcon,
                    title: "Visual Content Creation",
                    description: "Create stunning, scroll-stopping Pins that capture attention and drive engagement",
                  },
                  {
                    icon: Target,
                    title: "Advanced Targeting",
                    description: "Reach your ideal audience with Pinterest's powerful interest and keyword targeting",
                  },
                  {
                    icon: ShoppingCart,
                    title: "Shopping Ads Mastery",
                    description: "Drive e-commerce sales with Pinterest Shopping ads and product catalogs",
                  },
                  {
                    icon: TrendingUp,
                    title: "Campaign Optimization",
                    description: "Optimize campaigns for maximum ROI using data-driven strategies",
                  },
                  {
                    icon: Users2,
                    title: "Audience Development",
                    description: "Build and nurture engaged audiences that convert into loyal customers",
                  },
                  {
                    icon: PieChart,
                    title: "Analytics & Reporting",
                    description: "Track performance and make informed decisions using Pinterest Analytics",
                  },
                ].map((skill, index) => (
                  <div key={index} className="text-center">
                    <div className="w-12 h-12 bg-white dark:bg-slate-600 rounded-lg flex items-center justify-center mx-auto mb-4 shadow-md">
                      <skill.icon className="h-6 w-6 text-pink-500" />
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
          <Card className="bg-gradient-to-r from-pink-500 to-red-500 text-white border-0">
            <CardContent className="p-8">
              <h2 className="text-3xl font-bold mb-4">Ready to Master Pinterest Advertising?</h2>
              <p className="text-xl mb-6 opacity-90">
                Join 850+ students who have transformed their Pinterest marketing results
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button asChild size="lg" variant="secondary" className="btn-hover">
                  <Link href="/courses/pinterest-ads-pro">Access Course - PIN: 1111</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
