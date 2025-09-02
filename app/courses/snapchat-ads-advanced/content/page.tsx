"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, Play, Download, ExternalLink, ArrowRight, ArrowLeft, Mail, Award } from "lucide-react"
import { ModuleSurvey } from "@/components/module-survey"
import CertificateGenerator from "@/components/certificate-generator"

const modules = [
  {
    id: 1,
    title: "Snapchat Ads Manager Fundamentals",
    completed: false,
    content: {
      title: "Getting Started with Snapchat Advertising",
      description:
        "Master the fundamentals of Snapchat Ads Manager and understand the unique opportunities of advertising to Gen Z and millennial audiences.",
      learningObjectives: [
        "Setting up Snapchat Ads Manager account",
        "Understanding Snapchat's audience demographics",
        "Navigating the Ads Manager interface",
        "Setting up Snap Pixel for tracking",
      ],
      steps: [
        {
          title: "Step 1: Snapchat Ads Manager Setup",
          content:
            "Create your Snapchat Ads Manager account at ads.snapchat.com. Verify your business information and set up billing. Snapchat requires business verification for advertising, which helps maintain ad quality and user trust.",
          tips: "Snapchat's audience is 75% Gen Z and millennials, with high engagement rates. This makes it perfect for brands targeting younger demographics.",
        },
        {
          title: "Step 2: Understanding Snapchat's Unique Audience",
          content:
            "Snapchat reaches 90% of 13-24 year-olds and 75% of 13-34 year-olds in the US. Users spend an average of 30+ minutes daily on the platform, with high engagement rates for authentic, creative content. The platform is known for its privacy-focused approach.",
          tips: "Snapchat users prefer authentic, unpolished content over highly produced ads. Keep your creative native to the platform's style.",
        },
        {
          title: "Step 3: Ads Manager Interface Navigation",
          content:
            "Learn the Ads Manager dashboard, campaign creation workflow, and reporting sections. Understand the campaign structure: Campaign > Ad Set > Ad. Familiarize yourself with Snapchat's unique ad formats and creative requirements.",
          tips: "Use Snapchat's Creative Tools within Ads Manager to create ads that fit the platform's vertical, full-screen format.",
        },
        {
          title: "Step 4: Snap Pixel Implementation",
          content:
            "Install the Snap Pixel on your website to track conversions, build audiences for retargeting, and optimize campaigns. The pixel tracks user actions like purchases, sign-ups, and page views, enabling better campaign optimization.",
          tips: "Install the Snap Pixel on all pages of your website, not just conversion pages, to build comprehensive audience data.",
        },
      ],
    },
    survey: [
      {
        question: "What percentage of 13-24 year-olds does Snapchat reach in the US?",
        options: ["75%", "80%", "85%", "90%"],
        correct: 3,
      },
      {
        question: "How much time do users spend on Snapchat daily on average?",
        options: ["15+ minutes", "20+ minutes", "25+ minutes", "30+ minutes"],
        correct: 3,
      },
      {
        question: "What type of content do Snapchat users prefer?",
        options: [
          "Highly produced professional ads",
          "Authentic, unpolished content",
          "Text-heavy advertisements",
          "Horizontal video content",
        ],
        correct: 1,
      },
    ],
  },
  {
    id: 2,
    title: "Creative Formats & Video Advertising",
    completed: false,
    content: {
      title: "Mastering Snapchat's Creative Formats",
      description:
        "Learn to create compelling video ads and utilize Snapchat's unique creative formats to maximize engagement and conversions.",
      learningObjectives: [
        "Snapchat ad format specifications",
        "Video advertising best practices",
        "Story Ads and Collection Ads strategy",
        "Creative optimization techniques",
      ],
      steps: [
        {
          title: "Step 1: Snapchat Ad Format Specifications",
          content:
            "Master the technical requirements: 9:16 aspect ratio (1080x1920 pixels), video length 3-180 seconds, file size under 1GB. Understand Single Image or Video Ads, Story Ads, Collection Ads, and AR Lens Ads. Each format serves different campaign objectives.",
          tips: "Always design for mobile-first, vertical viewing. 95% of Snapchat usage is on mobile devices.",
        },
        {
          title: "Step 2: Video Advertising Excellence",
          content:
            "Create engaging video content that captures attention in the first 3 seconds. Use bright colors, clear audio, and compelling visuals. Include captions for sound-off viewing. Focus on storytelling that resonates with younger audiences.",
          tips: "Keep your brand reveal until after the first 3 seconds to prevent immediate skips. Hook viewers with intrigue first.",
        },
        {
          title: "Step 3: Story Ads and Collection Ads",
          content:
            "Story Ads appear between user stories and feel native to the platform. Collection Ads showcase multiple products in a tappable format. Both formats drive higher engagement when they match Snapchat's authentic, personal content style.",
          tips: "Story Ads have a 5x higher swipe-up rate than other formats. Make them feel like content from a friend, not an advertisement.",
        },
        {
          title: "Step 4: Creative Testing and Optimization",
          content:
            "Test different creative variations, calls-to-action, and messaging approaches. Use Snapchat's Creative Tools for quick ad creation. Monitor creative fatigue and refresh ads regularly to maintain performance.",
          tips: "Refresh creative every 7-14 days to prevent ad fatigue. Snapchat users expect fresh, current content.",
        },
      ],
    },
    survey: [
      {
        question: "What is the optimal aspect ratio for Snapchat ads?",
        options: ["16:9", "1:1", "4:5", "9:16"],
        correct: 3,
      },
      {
        question: "How long should you capture attention in Snapchat video ads?",
        options: ["First 1 second", "First 3 seconds", "First 5 seconds", "First 10 seconds"],
        correct: 1,
      },
      {
        question: "How much higher is the swipe-up rate for Story Ads compared to other formats?",
        options: ["2x higher", "3x higher", "4x higher", "5x higher"],
        correct: 3,
      },
    ],
  },
  {
    id: 3,
    title: "AR Lenses & Advanced Targeting",
    completed: false,
    content: {
      title: "AR Lenses and Precision Targeting",
      description:
        "Master Snapchat's AR Lens advertising and advanced targeting capabilities to create immersive brand experiences and reach your ideal audience.",
      learningObjectives: [
        "AR Lens advertising strategy",
        "Advanced audience targeting options",
        "Lookalike and custom audience creation",
        "Campaign optimization and scaling",
      ],
      steps: [
        {
          title: "Step 1: AR Lens Advertising Strategy",
          content:
            "AR Lenses are Snapchat's most engaging ad format, with users spending an average of 75+ seconds interacting with branded lenses. Create immersive experiences that let users try products, play games, or transform their appearance while naturally incorporating your brand.",
          tips: "AR Lenses work best for beauty, fashion, entertainment, and food brands. Focus on fun, shareable experiences rather than hard selling.",
        },
        {
          title: "Step 2: Advanced Targeting Capabilities",
          content:
            "Utilize Snapchat's targeting options: demographics, interests, behaviors, location, and device targeting. Leverage Snapchat Lifestyle Categories, which are based on user behavior and content engagement patterns unique to the platform.",
          tips: "Combine 2-3 targeting criteria for optimal reach. Over-targeting can limit your audience size and increase costs.",
        },
        {
          title: "Step 3: Custom and Lookalike Audiences",
          content:
            "Create custom audiences from your customer data, website visitors (via Snap Pixel), or app users. Build lookalike audiences based on your best customers to find similar users on Snapchat. These audiences typically have higher conversion rates.",
          tips: "Use your highest-value customers as the seed audience for lookalikes. Quality over quantity in your source audience leads to better results.",
        },
        {
          title: "Step 4: Campaign Optimization and Scaling",
          content:
            "Monitor key metrics like Swipe Up Rate, Video View Rate, and conversion metrics. Use Snapchat's automated bidding strategies once you have sufficient data. Scale successful campaigns by increasing budgets gradually and expanding to similar audiences.",
          tips: "Increase budgets by no more than 20-30% every 3-4 days to avoid disrupting the algorithm's learning phase.",
        },
      ],
    },
    survey: [
      {
        question: "How long do users spend on average interacting with branded AR Lenses?",
        options: ["45+ seconds", "60+ seconds", "75+ seconds", "90+ seconds"],
        correct: 2,
      },
      {
        question: "Which industries work best with AR Lens advertising?",
        options: [
          "B2B and finance",
          "Beauty, fashion, entertainment, and food",
          "Real estate and automotive",
          "Healthcare and education",
        ],
        correct: 1,
      },
      {
        question: "By how much should you increase budgets when scaling successful campaigns?",
        options: ["10-15%", "20-30%", "40-50%", "60-70%"],
        correct: 1,
      },
    ],
  },
]

const certificateData = {
  studentName: "Snapchat Advertiser",
  courseName: "Snapchat Ads Advanced",
  completionDate: new Date().toLocaleDateString(),
  certificateId: `CERT-SA-${Date.now()}`,
  instructorName: "Tobix Technology",
  courseHours: 20,
  grade: "A+",
}

export default function SnapchatAdsAdvancedContent() {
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
            <Badge className="mb-4 bg-green-500">Course Completed!</Badge>
            <h1 className="text-4xl font-bold mb-4">Congratulations!</h1>
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-6">
              You have successfully completed the Snapchat Ads Advanced course.
            </p>
          </div>
          <CertificateGenerator certificateData={certificateData} />
          <div className="text-center mt-8">
            <Button onClick={() => setShowCertificate(false)} variant="outline" className="bg-transparent">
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
          <Badge className="mb-4 bg-green-500 animate-pulse">Access Granted</Badge>
          <h1 className="text-4xl font-bold mb-4">Snapchat Ads Advanced</h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-6">Complete Tutorial & Resources</p>

          <div className="max-w-md mx-auto mb-6">
            <div className="flex justify-between text-sm mb-2">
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
                <CardTitle className="flex items-center">
                  <Play className="h-5 w-5 mr-2" />
                  Module {currentModule}: {currentModuleData?.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold mb-2">{currentModuleData?.content.title}</h3>
                  <p className="text-gray-600 dark:text-gray-300 mb-4">{currentModuleData?.content.description}</p>
                </div>

                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">What You'll Learn:</h4>
                  <ul className="space-y-1 text-sm">
                    {currentModuleData?.content.learningObjectives.map((objective, index) => (
                      <li key={index} className="flex items-center">
                        <CheckCircle className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                        {objective}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-6">
                  {currentModuleData?.content.steps.map((step, index) => (
                    <div key={index} className="border-l-4 border-blue-500 pl-4">
                      <h4 className="font-semibold mb-2">{step.title}</h4>
                      <p className="text-gray-600 dark:text-gray-300 mb-3">{step.content}</p>
                      {step.tips && (
                        <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-lg">
                          <h5 className="font-semibold text-yellow-800 dark:text-yellow-200 mb-1">💡 Pro Tip:</h5>
                          <p className="text-yellow-700 dark:text-yellow-300 text-sm">{step.tips}</p>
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
                    className="btn-hover bg-transparent"
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Previous Module
                  </Button>

                  <Button
                    onClick={handleNextModule}
                    disabled={currentModule === modules.length && completedModules.includes(currentModule)}
                    className="btn-primary btn-hover"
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
                <CardTitle>Course Progress</CardTitle>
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
                        className={`text-sm text-left hover:text-blue-500 transition-colors ${
                          currentModule === module.id ? "text-blue-500 font-medium" : ""
                        }`}
                      >
                        Module {module.id}: {module.title}
                      </button>
                      {completedModules.includes(module.id) ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : currentModule === module.id ? (
                        <div className="w-4 h-4 border-2 border-blue-500 rounded-full animate-pulse" />
                      ) : (
                        <div className="w-4 h-4 border-2 border-gray-300 rounded-full" />
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="card-hover">
              <CardHeader>
                <CardTitle>Resources</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button variant="outline" size="sm" className="w-full justify-start bg-transparent btn-hover">
                  <Download className="h-4 w-4 mr-2" />
                  Snapchat Ads Guide
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start bg-transparent btn-hover">
                  <Download className="h-4 w-4 mr-2" />
                  Creative Templates
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start bg-transparent btn-hover">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Snapchat Ads Manager
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start bg-transparent btn-hover">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Lens Studio
                </Button>
              </CardContent>
            </Card>

            <Card className="card-hover">
              <CardHeader>
                <CardTitle>Need Help?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">Have questions about this course?</p>
                <Button size="sm" className="w-full btn-hover">
                  <Mail className="h-4 w-4 mr-2" />
                  Contact Support
                </Button>
              </CardContent>
            </Card>

            {completedModules.length === modules.length && (
              <Card className="card-hover border-green-200 dark:border-green-800">
                <CardHeader>
                  <CardTitle className="text-green-600 dark:text-green-400">Course Completed!</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                    Congratulations! You've completed all modules.
                  </p>
                  <Button onClick={() => setShowCertificate(true)} size="sm" className="w-full btn-hover">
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
