"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, Play, Download, ExternalLink, ArrowRight, ArrowLeft, Mail, Award } from "lucide-react"
import { ModuleSurvey } from "@/components/module-survey"
import { CertificateGenerator } from "@/components/certificate-generator"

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
    completed: false,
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
    survey: [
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
  {
    id: 3,
    title: "Advanced Targeting & Optimization",
    completed: false,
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
    survey: [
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
]

const certificateData = {
  studentName: "TikTok Advertiser",
  courseName: "TikTok Ads Mastery",
  completionDate: new Date().toLocaleDateString(),
  certificateId: `CERT-TT-${Date.now()}`,
  instructorName: "Tobix Technology",
  courseHours: 25,
  grade: "A+",
}

export default function TikTokAdsMasteryContent() {
  const [currentModule, setCurrentModule] = useState(1)
  const [completedModules, setCompletedModules] = useState<number[]>([])
  const [showSurvey, setShowSurvey] = useState(false)
  const [surveyCompleted, setSurveyCompleted] = useState<number[]>([])
  const [showCertificate, setShowCertificate] = useState(false)

  const currentModuleData = modules.find((m) => m.id === currentModule)
  const progress = (completedModules.length / modules.length) * 100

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
      setShowSurvey(false)
    }
  }

  if (showCertificate) {
    return (
      <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <Badge className="mb-4 bg-green-500 text-foreground">Course Completed!</Badge>
            <h1 className="text-4xl font-bold mb-4 text-foreground">Congratulations!</h1>
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-6 text-muted-foreground">
              You have successfully completed the TikTok Ads Mastery course.
            </p>
          </div>
          <CertificateGenerator />
          <div className="text-center mt-8">
            <Button
              onClick={() => setShowCertificate(false)}
              variant="outline"
              className="bg-transparent text-foreground"
            >
              Back to Course
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (showSurvey && currentModuleData) {
    return (
      <ModuleSurvey module={currentModuleData} onComplete={handleSurveyComplete} onBack={() => setShowSurvey(false)} />
    )
  }

  return (
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <Badge className="mb-4 bg-gradient-to-r from-pink-500 to-purple-600 text-white animate-pulse text-foreground">
            Access Granted
          </Badge>
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent text-foreground">
            TikTok Ads Mastery
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-6 text-muted-foreground">
            Complete Tutorial & Resources
          </p>

          <div className="max-w-md mx-auto mb-6">
            <div className="flex justify-between text-sm mb-2 text-muted-foreground">
              <span>Course Progress</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="flex items-center text-foreground">
                  <Play className="h-5 w-5 mr-2" />
                  Module {currentModule}: {currentModuleData?.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold mb-2 text-foreground">{currentModuleData?.content.title}</h3>
                  <p className="text-gray-600 dark:text-gray-300 mb-4 text-muted-foreground">
                    {currentModuleData?.content.description}
                  </p>
                </div>

                <div className="bg-gradient-to-r from-pink-50 to-purple-50 dark:from-pink-900/20 dark:to-purple-900/20 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2 text-foreground">What You'll Learn:</h4>
                  <ul className="space-y-1 text-sm">
                    {currentModuleData?.content.learningObjectives.map((objective, index) => (
                      <li key={index} className="flex items-center text-foreground">
                        <CheckCircle className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                        {objective}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-6">
                  {currentModuleData?.content.steps.map((step, index) => (
                    <div key={index} className="border-l-4 border-gradient-to-b from-pink-500 to-purple-500 pl-4">
                      <h4 className="font-semibold mb-2 text-foreground">{step.title}</h4>
                      <p className="text-gray-600 dark:text-gray-300 mb-3 text-muted-foreground">{step.content}</p>
                      {step.tips && (
                        <div className="bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 p-3 rounded-lg">
                          <h5 className="font-semibold text-yellow-800 dark:text-yellow-200 mb-1 text-foreground">
                            💡 Pro Tip:
                          </h5>
                          <p className="text-yellow-700 dark:text-yellow-300 text-sm text-muted-foreground">
                            {step.tips}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex justify-between pt-6 border-t">
                  <Button
                    variant="outline"
                    onClick={handlePreviousModule}
                    disabled={currentModule === 1}
                    className="btn-hover bg-transparent text-foreground"
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Previous Module
                  </Button>

                  <Button
                    onClick={handleNextModule}
                    disabled={currentModule === modules.length && completedModules.includes(currentModule)}
                    className="bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white btn-hover text-foreground"
                  >
                    {currentModule === modules.length ? "Complete Course" : "Next Module"}
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="text-foreground">Course Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {modules.map((module) => (
                    <div key={module.id} className="flex items-center justify-between">
                      <button
                        onClick={() => {
                          setCurrentModule(module.id)
                          setShowSurvey(false)
                        }}
                        className={`text-sm text-left hover:text-pink-500 transition-colors ${
                          currentModule === module.id ? "text-pink-500 font-medium text-foreground" : "text-foreground"
                        }`}
                      >
                        Module {module.id}: {module.title}
                      </button>
                      {completedModules.includes(module.id) ? (
                        <CheckCircle className="h-4 w-4 text-green-500 text-foreground" />
                      ) : currentModule === module.id ? (
                        <div className="w-4 h-4 border-2 border-pink-500 rounded-full animate-pulse text-foreground" />
                      ) : (
                        <div className="w-4 h-4 border-2 border-gray-300 rounded-full text-foreground" />
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="text-foreground">Resources</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start bg-transparent btn-hover text-foreground"
                >
                  <Download className="h-4 w-4 mr-2" />
                  TikTok Ads Guide
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start bg-transparent btn-hover text-foreground"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Creative Templates
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start bg-transparent btn-hover text-foreground"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  TikTok Ads Manager
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start bg-transparent btn-hover text-foreground"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  TikTok Creative Center
                </Button>
              </CardContent>
            </Card>

            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="text-foreground">Need Help?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3 text-muted-foreground">
                  Have questions about this course?
                </p>
                <Button size="sm" className="w-full btn-hover text-foreground">
                  <Mail className="h-4 w-4 mr-2" />
                  Contact Support
                </Button>
              </CardContent>
            </Card>

            {completedModules.length === modules.length && (
              <Card className="card-hover border-green-200 dark:border-green-800">
                <CardHeader>
                  <CardTitle className="text-green-600 dark:text-green-400 text-foreground">
                    Course Completed!
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-3 text-muted-foreground">
                    Congratulations! You've completed all modules.
                  </p>
                  <Button
                    onClick={() => setShowCertificate(true)}
                    size="sm"
                    className="w-full btn-hover text-foreground"
                  >
                    <Award className="h-4 w-4 mr-2" />
                    Get Certificate
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
