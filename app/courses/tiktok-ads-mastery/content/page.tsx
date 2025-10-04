"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, Play, ChevronLeft, ChevronRight, BookOpen, Target, Eye, Lock } from "lucide-react"
import { CourseContentWithAI } from "@/components/course-content-with-ai"
import { useRouter } from "next/router"

const modules = [
  {
    id: 1,
    title: "TikTok Ads Fundamentals",
    completed: false,
    content: {
      title: "Getting Started with TikTok Advertising",
      description:
        "Master the fundamentals of TikTok advertising and understand how to reach Gen Z and millennial audiences with authentic, engaging content.",
      learningObjectives: [
        "Setting up TikTok Ads Manager account",
        "Understanding TikTok's unique audience and culture",
        "Navigating the TikTok Ads Manager interface",
        "Setting up TikTok Pixel for conversion tracking",
      ],
      steps: [
        {
          title: "Step 1: TikTok Ads Manager Account Setup",
          content:
            "Create your TikTok Ads Manager account at ads.tiktok.com. Complete business verification by providing accurate business information, tax details, and payment methods. TikTok requires thorough verification to ensure ad quality and platform safety.",
          tips: "TikTok has over 1 billion monthly active users, with 60% being Gen Z (ages 16-24). This makes it the perfect platform for brands targeting younger demographics with authentic, creative content.",
        },
        {
          title: "Step 2: Understanding TikTok's Unique Culture",
          content:
            "TikTok users value authenticity, creativity, and entertainment over polished advertising. The platform thrives on trends, challenges, and user-generated content. Users spend an average of 52 minutes per day on the app, with high engagement rates for content that feels native to the platform.",
          tips: "Success on TikTok comes from understanding that users don't want to be 'sold to' - they want to be entertained, educated, or inspired. Your ads should feel like content, not advertisements.",
        },
        {
          title: "Step 3: TikTok Ads Manager Interface Navigation",
          content:
            "Learn the dashboard layout, campaign creation workflow, and reporting sections. Understand TikTok's campaign structure: Campaign > Ad Group > Ad. Familiarize yourself with TikTok's unique ad formats including In-Feed Ads, Spark Ads, and Branded Effects.",
          tips: "Use TikTok's Creative Center to discover trending content, popular hashtags, and successful ad examples in your industry. This tool is invaluable for creative inspiration.",
        },
        {
          title: "Step 4: TikTok Pixel Implementation",
          content:
            "Install the TikTok Pixel on your website to track user actions, optimize campaigns, and build custom audiences. The pixel tracks events like page views, purchases, and sign-ups, enabling better campaign performance and retargeting capabilities.",
          tips: "Install the TikTok Pixel on all pages of your website, not just conversion pages. This builds comprehensive user data for better audience targeting and campaign optimization.",
        },
      ],
    },
    survey: [
      {
        question: "What percentage of TikTok users are Gen Z (ages 16-24)?",
        options: ["40%", "50%", "60%", "70%"],
        correct: 2,
      },
      {
        question: "How much time do users spend on TikTok daily on average?",
        options: ["32 minutes", "42 minutes", "52 minutes", "62 minutes"],
        correct: 2,
      },
      {
        question: "What do TikTok users value most in content?",
        options: [
          "High production value",
          "Authenticity and entertainment",
          "Professional advertising",
          "Long-form content",
        ],
        correct: 1,
      },
    ],
  },
  {
    id: 2,
    title: "Viral Content Creation",
    content: {
      title: "Creating TikTok Content That Converts",
      description:
        "Learn to create engaging, viral-worthy content that captures attention, drives engagement, and converts viewers into customers.",
      learningObjectives: [
        "TikTok video format specifications and best practices",
        "Hook creation and attention-grabbing techniques",
        "Trend identification and participation strategies",
        "User-generated content and Spark Ads utilization",
      ],
      steps: [
        {
          title: "Step 1: TikTok Video Specifications and Best Practices",
          content:
            "Master TikTok's technical requirements: 9:16 aspect ratio (1080x1920 pixels), video length 9-60 seconds (15-30 seconds optimal), file size under 500MB. Understand that TikTok prioritizes vertical, mobile-first content with clear audio and engaging visuals.",
          tips: "The first 3 seconds are crucial - 70% of users decide whether to continue watching within this timeframe. Start with your strongest hook, not your brand logo.",
        },
        {
          title: "Step 2: Creating Irresistible Hooks",
          content:
            "Develop compelling opening lines that stop the scroll. Use techniques like asking questions, making bold statements, showing transformations, or teasing valuable information. Your hook should create curiosity or promise value within the first 3 seconds.",
          tips: "Test different hook styles: 'POV:', 'This changed everything:', 'You're doing it wrong:', 'Here's what nobody tells you:'. These patterns consistently perform well on TikTok.",
        },
        {
          title: "Step 3: Trend Identification and Participation",
          content:
            "Use TikTok's Discover page, Creative Center, and trending hashtags to identify viral trends early. Participate in trends by adding your unique brand perspective while maintaining the trend's core elements. Time your trend participation for maximum reach.",
          tips: "Jump on trends early but not too early. The sweet spot is when a trend has some momentum but hasn't peaked yet. Use trending sounds and hashtags to increase discoverability.",
        },
        {
          title: "Step 4: Spark Ads and User-Generated Content",
          content:
            "Leverage Spark Ads to promote existing organic content that's already performing well. Encourage user-generated content through challenges, hashtags, and collaborations. UGC feels more authentic and often outperforms traditional ads.",
          tips: "Spark Ads can boost organic posts by up to 142% compared to regular ads. Always ask permission before using someone else's content, and consider partnering with creators for authentic promotion.",
        },
      ],
    },
    survey: {
      questions: [
        {
          question: "What is the optimal video length for TikTok ads?",
          options: ["9-15 seconds", "15-30 seconds", "30-45 seconds", "45-60 seconds"],
          correct: 1,
        },
        {
          question: "Within how many seconds do most users decide to continue watching?",
          options: ["1 second", "3 seconds", "5 seconds", "7 seconds"],
          correct: 1,
        },
        {
          question: "How much can Spark Ads boost performance compared to regular ads?",
          options: ["42%", "92%", "142%", "192%"],
          correct: 2,
        },
      ],
    },
  },
  {
    id: 3,
    title: "Advanced Targeting & Optimization",
    content: {
      title: "Advanced TikTok Advertising Strategies",
      description:
        "Master advanced targeting options, campaign optimization techniques, and scaling strategies to maximize your TikTok advertising ROI.",
      learningObjectives: [
        "Advanced audience targeting and custom audience creation",
        "Campaign optimization and performance analysis",
        "Scaling strategies and budget management",
        "TikTok Shop integration and e-commerce optimization",
      ],
      steps: [
        {
          title: "Step 1: Advanced Audience Targeting",
          content:
            "Utilize TikTok's targeting options including demographics, interests, behaviors, and device targeting. Create custom audiences from website visitors, app users, and customer lists. Build lookalike audiences based on your best customers for expanded reach.",
          tips: "TikTok's interest targeting is based on user interactions, not just profile information. Combine 2-3 targeting criteria for optimal reach without over-narrowing your audience.",
        },
        {
          title: "Step 2: Campaign Optimization Techniques",
          content:
            "Monitor key performance indicators like CTR, CVR, CPA, and ROAS. Use TikTok's automated bidding strategies and campaign budget optimization. Implement A/B testing for creatives, audiences, and placements to identify top performers.",
          tips: "Allow campaigns to run for at least 3-7 days before making major changes. TikTok's algorithm needs time to learn and optimize. Make incremental adjustments rather than dramatic changes.",
        },
        {
          title: "Step 3: Scaling Successful Campaigns",
          content:
            "Scale winning campaigns by gradually increasing budgets (20-50% every 2-3 days), duplicating successful ad groups, and expanding to similar audiences. Use horizontal scaling (more ad groups) and vertical scaling (higher budgets) strategically.",
          tips: "Don't increase budgets too quickly as it can disrupt the algorithm's learning phase. Monitor performance closely when scaling and be prepared to adjust if performance declines.",
        },
        {
          title: "Step 4: TikTok Shop Integration",
          content:
            "Integrate TikTok Shop for seamless in-app purchasing experiences. Use Shopping Ads to showcase products directly in the feed. Optimize product catalogs and leverage live shopping features for real-time engagement and sales.",
          tips: "TikTok Shop ads have 1.5x higher conversion rates than regular traffic campaigns. Ensure your product pages are mobile-optimized and load quickly for the best user experience.",
        },
      ],
    },
    survey: {
      questions: [
        {
          question: "How much should you increase budgets when scaling successful campaigns?",
          options: ["10-20%", "20-50%", "50-100%", "100-200%"],
          correct: 1,
        },
        {
          question: "How long should you let campaigns run before making major changes?",
          options: ["1-2 days", "3-7 days", "7-14 days", "14-30 days"],
          correct: 1,
        },
        {
          question: "How much higher are TikTok Shop ad conversion rates compared to regular traffic campaigns?",
          options: ["1.2x higher", "1.5x higher", "2x higher", "2.5x higher"],
          correct: 1,
        },
      ],
    },
  },
]

export default function TikTokAdsMasteryContent() {
  const router = useRouter()
  const [currentModule, setCurrentModule] = useState(1)
  const [completedModules, setCompletedModules] = useState<number[]>([])
  const [showSurvey, setShowSurvey] = useState(false)
  const [surveyCompleted, setSurveyCompleted] = useState<number[]>([])
  const [showCertificate, setShowCertificate] = useState(false)
  const [currentSection, setCurrentSection] = useState(0)

  const currentModuleData = modules.find((m) => m.id === currentModule)
  const progress = (completedModules.length / modules.length) * 100
  const totalSections = currentModuleData ? currentModuleData.content.steps.length : 0
  const currentSectionData = currentModuleData ? currentModuleData.content.steps[currentSection] : {}

  const handleNextModule = () => {
    if (currentModule < modules.length) {
      setShowSurvey(true)
    }
  }

  const handleSurveyComplete = (passed: boolean) => {
    if (passed) {
      setCompletedModules((prev) => [...prev, currentModule])
      setSurveyCompleted((prev) => [...prev, currentModule])
      setShowSurvey(false)
      if (currentModule < modules.length) {
        setCurrentModule((prev) => prev + 1)
        setCurrentSection(0)
      } else {
        setShowCertificate(true)
      }
    } else {
      setShowSurvey(false)
    }
  }

  const handlePreviousModule = () => {
    if (currentModule > 1) {
      setCurrentModule((prev) => prev - 1)
      setCurrentSection(0)
      setShowSurvey(false)
    }
  }

  const handleModuleSelect = (index: number) => {
    setCurrentModule(index + 1)
    setCurrentSection(0)
  }

  const handleNextSection = () => {
    if (currentSection < totalSections - 1) {
      setCurrentSection((prev) => prev + 1)
    } else {
      setShowSurvey(true)
    }
  }

  const handlePrevSection = () => {
    if (currentSection > 0) {
      setCurrentSection((prev) => prev - 1)
    }
  }

  return (
    <CourseContentWithAI>
      <div className="min-h-screen bg-gradient-to-br from-yellow-50 to-orange-100 dark:from-gray-900 dark:to-gray-800">
        <div className="container mx-auto px-4 py-8 max-w-6xl">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <Button
                variant="ghost"
                onClick={() => router.push("/courses/tiktok-ads-mastery")}
                className="flex items-center text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
              >
                <ChevronLeft className="h-4 w-4 mr-2" />
                Back to Course
              </Button>
              <Badge
                variant="secondary"
                className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
              >
                Module {currentModule} of {modules.length}
              </Badge>
            </div>

            <div className="text-center mb-6">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">TikTok Ads Mastery</h1>
              <p className="text-gray-600 dark:text-gray-300">
                Master TikTok advertising with AR technology and advanced targeting
              </p>
            </div>

            {/* Progress Bar */}
            <div className="mb-6">
              <div className="flex justify-between text-sm text-gray-600 dark:text-gray-300 mb-2">
                <span>Module Progress</span>
                <span>{Math.round(progress)}% Complete</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Sidebar */}
            <div className="lg:col-span-1">
              <Card className="sticky top-8">
                <CardHeader>
                  <CardTitle className="flex items-center text-lg">
                    <BookOpen className="h-5 w-5 mr-2" />
                    Course Modules
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {modules.map((module, index) => (
                    <button
                      key={module.id}
                      onClick={() => handleModuleSelect(index)}
                      disabled={index > completedModules.length}
                      className={`w-full text-left p-3 rounded-lg transition-colors ${
                        index === currentModule - 1
                          ? "bg-yellow-100 text-yellow-900 dark:bg-yellow-900 dark:text-yellow-100"
                          : index <= completedModules.length
                            ? "hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
                            : "text-gray-400 dark:text-gray-500 cursor-not-allowed"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          {completedModules.includes(index) ? (
                            <CheckCircle className="h-4 w-4 mr-2 text-green-500" />
                          ) : index === currentModule - 1 ? (
                            <Play className="h-4 w-4 mr-2" />
                          ) : (
                            <Lock className="h-4 w-4 mr-2" />
                          )}
                          <div>
                            <div className="font-medium text-sm">{module.title}</div>
                            <div className="text-xs opacity-75">
                              {module.content.steps.length} lessons • {module.content.steps.length * 10} minutes
                            </div>
                          </div>
                        </div>
                        {/* module.icon */}
                      </div>
                    </button>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-3">
              <Card className="mb-6">
                <CardHeader className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-t-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center text-xl">
                        {currentModuleData?.icon}
                        <span className="ml-2">{currentModuleData?.title}</span>
                      </CardTitle>
                      <p className="mt-2 opacity-90">{currentModuleData?.content.description}</p>
                    </div>
                    <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
                      {totalSections * 10} minutes
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="mb-6">
                    <h3 className="font-semibold text-lg mb-3">Learning Objectives</h3>
                    <ul className="space-y-2">
                      {currentModuleData?.content.learningObjectives.map((objective, index) => (
                        <li key={index} className="flex items-start">
                          <Target className="h-4 w-4 mr-2 mt-1 text-yellow-500 flex-shrink-0" />
                          <span className="text-gray-700 dark:text-gray-300">{objective}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {/* <Separator /> */}
                </CardContent>
              </Card>

              {/* Section Content */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xl">{currentSectionData.title}</CardTitle>
                    <Badge variant="outline">
                      Section {currentSection + 1} of {totalSections}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="prose prose-gray dark:prose-invert max-w-none">
                  <div
                    className="space-y-4"
                    dangerouslySetInnerHTML={{
                      __html: currentSectionData.content
                        .split("\n\n")
                        .map((paragraph) => {
                          if (paragraph.startsWith("**") && paragraph.endsWith("**")) {
                            return `<h3 class="text-lg font-semibold text-gray-900 dark:text-white mt-6 mb-3">${paragraph.slice(2, -2)}</h3>`
                          }
                          if (paragraph.startsWith("• ")) {
                            const items = paragraph.split("\n").filter((item) => item.startsWith("• "))
                            return `<ul class="list-disc list-inside space-y-1 ml-4">${items.map((item) => `<li class="text-gray-700 dark:text-gray-300">${item.slice(2)}</li>`).join("")}</ul>`
                          }
                          return `<p class="text-gray-700 dark:text-gray-300 leading-relaxed">${paragraph}</p>`
                        })
                        .join(""),
                    }}
                  />
                </CardContent>
                <CardContent className="border-t bg-gray-50 dark:bg-gray-800/50">
                  <div className="flex items-center justify-between">
                    <Button
                      variant="outline"
                      onClick={handlePrevSection}
                      disabled={currentSection === 0}
                      className="flex items-center bg-transparent"
                    >
                      <ChevronLeft className="h-4 w-4 mr-2" />
                      Previous
                    </Button>
                    <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
                      <Eye className="h-4 w-4" />
                      <span>
                        Section {currentSection + 1} of {totalSections}
                      </span>
                    </div>
                    <Button
                      onClick={handleNextSection}
                      className="flex items-center bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600"
                    >
                      {currentSection === totalSections - 1 ? "Complete Module" : "Next"}
                      <ChevronRight className="h-4 w-4 ml-2" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </CourseContentWithAI>
  )
}
