"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, Play, Download, ExternalLink, ArrowRight, ArrowLeft, Mail } from "lucide-react"
import { ModuleSurvey } from "@/components/module-survey"

const modules = [
  {
    id: 1,
    title: "Facebook Ads Manager Setup",
    completed: false,
    content: {
      title: "Getting Started with Facebook Ads Manager",
      description:
        "Welcome to the complete Facebook Ads Mastery course! In this first module, we'll set up your Facebook Ads Manager account and understand the interface.",
      learningObjectives: [
        "Creating your Business Manager account",
        "Setting up payment methods",
        "Understanding the Ads Manager interface",
        "Installing Facebook Pixel",
      ],
      steps: [
        {
          title: "Step 1: Create Your Business Manager Account",
          content:
            "Go to business.facebook.com and click 'Create Account'. This is essential for managing your ads professionally and keeping your personal and business accounts separate.",
          tips: "Always use Business Manager instead of your personal Facebook account for advertising. This provides better organization, security, and professional credibility.",
        },
        {
          title: "Step 2: Add Your Facebook Page",
          content:
            "In Business Manager, go to Business Settings → Pages → Add. You can either add an existing page or create a new one for your business.",
          tips: "Make sure your Facebook page is complete with profile picture, cover photo, and business information before running ads.",
        },
        {
          title: "Step 3: Set Up Payment Method",
          content:
            "Navigate to Business Settings → Payments → Payment Methods. Add your credit card or PayPal account to fund your advertising campaigns.",
          tips: "Set up automatic payments to ensure your ads don't stop running due to payment issues.",
        },
        {
          title: "Step 4: Install Facebook Pixel",
          content:
            "The Facebook Pixel is crucial for tracking conversions and optimizing your ads. Go to Events Manager → Connect Data Sources → Web → Facebook Pixel.",
          tips: "Install the pixel on every page of your website, not just landing pages. This helps with better audience targeting and optimization.",
        },
      ],
    },
    survey: [
      {
        question: "What is the main benefit of using Business Manager instead of a personal Facebook account?",
        options: [
          "It's free to use",
          "Better organization, security, and professional credibility",
          "You can create more ads",
          "It has better customer support",
        ],
        correct: 1,
      },
      {
        question: "Where do you install the Facebook Pixel?",
        options: [
          "Only on landing pages",
          "Only on the homepage",
          "On every page of your website",
          "Only on product pages",
        ],
        correct: 2,
      },
      {
        question: "What should you set up to ensure your ads don't stop running?",
        options: ["Manual payments only", "Automatic payments", "Daily budget limits", "Campaign schedules"],
        correct: 1,
      },
    ],
  },
  {
    id: 2,
    title: "Campaign Structure & Objectives",
    completed: false,
    content: {
      title: "Understanding Facebook's Three-Level Structure",
      description:
        "Facebook ads are organized in a three-level hierarchy: Campaign → Ad Set → Ad. Each level serves a specific purpose and understanding this structure is crucial for success.",
      learningObjectives: [
        "Understanding the three-level ad structure",
        "Choosing the right campaign objectives",
        "Setting up campaign budgets",
        "Campaign naming conventions",
      ],
      steps: [
        {
          title: "Campaign Level: Choose Your Objective",
          content:
            "At the campaign level, you choose what you want to achieve. Facebook offers various objectives like Traffic, Conversions, Lead Generation, Brand Awareness, and Reach. Your objective determines how Facebook optimizes your ads.",
          tips: "Choose objectives based on your business goals, not what seems easiest. If you want sales, choose Conversions, not Traffic.",
        },
        {
          title: "Ad Set Level: Define Your Audience",
          content:
            "This is where you define WHO sees your ads. You'll set your target audience, budget, schedule, and ad placements. This level controls the delivery of your ads.",
          tips: "Start with broader audiences and let Facebook's algorithm find the best people within that audience.",
        },
        {
          title: "Ad Level: Create Your Creative",
          content:
            "Here you create the actual ad that people will see - images, videos, headlines, and ad copy. You can have multiple ads within one ad set to test different creatives.",
          tips: "Always test multiple ad creatives. What you think will work best often isn't what performs best.",
        },
        {
          title: "Campaign Objectives Explained",
          content:
            "Traffic: Drive people to your website. Conversions: Get people to take action on your website. Lead Generation: Collect leads directly on Facebook. Brand Awareness: Increase awareness of your brand. Reach: Show your ad to as many people as possible.",
          tips: "Match your objective to your business goal. Don't use Traffic objective if you want sales - use Conversions instead.",
        },
      ],
    },
    survey: [
      {
        question: "What are the three levels of Facebook's ad structure?",
        options: [
          "Campaign → Audience → Creative",
          "Campaign → Ad Set → Ad",
          "Objective → Budget → Placement",
          "Account → Campaign → Results",
        ],
        correct: 1,
      },
      {
        question: "If you want to generate sales on your website, which objective should you choose?",
        options: ["Traffic", "Reach", "Conversions", "Brand Awareness"],
        correct: 2,
      },
      {
        question: "At which level do you define your target audience?",
        options: ["Campaign Level", "Ad Set Level", "Ad Level", "Account Level"],
        correct: 1,
      },
    ],
  },
  {
    id: 3,
    title: "Audience Targeting Mastery",
    completed: false,
    content: {
      title: "Advanced Audience Targeting Strategies",
      description:
        "Learn how to create highly targeted audiences that convert. We'll cover demographics, interests, behaviors, custom audiences, and lookalike audiences.",
      learningObjectives: [
        "Creating detailed targeting audiences",
        "Building custom audiences from your data",
        "Creating lookalike audiences",
        "Understanding audience overlap and exclusions",
      ],
      steps: [
        {
          title: "Demographics and Basic Targeting",
          content:
            "Start with basic demographics like age, gender, location, and language. Be specific but not too narrow. A good starting audience size is 1-5 million people.",
          tips: "Don't over-target. Facebook's algorithm works best with some room to optimize within your audience parameters.",
        },
        {
          title: "Interest and Behavior Targeting",
          content:
            "Layer on interests related to your product or service. Use Facebook's detailed targeting options to find people interested in your competitors, related topics, or specific behaviors.",
          tips: "Test broad interests vs. specific interests. Sometimes broader targeting performs better due to Facebook's optimization.",
        },
        {
          title: "Custom Audiences",
          content:
            "Upload your customer email list, website visitors (via Pixel), or app users to create custom audiences. These are your warmest audiences and often convert best.",
          tips: "Always exclude existing customers when targeting lookalike audiences to avoid wasting budget on people who already bought.",
        },
        {
          title: "Lookalike Audiences",
          content:
            "Create lookalike audiences based on your best customers. Start with 1% lookalikes (most similar) and test up to 5% for broader reach.",
          tips: "Use your highest-value customers as the source for lookalike audiences, not just any customer list.",
        },
      ],
    },
    survey: [
      {
        question: "What's a good starting audience size for Facebook ads?",
        options: ["100,000 - 500,000 people", "1-5 million people", "10+ million people", "Less than 50,000 people"],
        correct: 1,
      },
      {
        question: "Which audience type typically converts best?",
        options: [
          "Interest-based audiences",
          "Demographic audiences",
          "Custom audiences (existing customers/website visitors)",
          "Lookalike audiences",
        ],
        correct: 2,
      },
      {
        question: "When creating lookalike audiences, what percentage should you start with?",
        options: ["10%", "5%", "1%", "15%"],
        correct: 2,
      },
    ],
  },
  {
    id: 4,
    title: "Creative Strategy & Testing",
    completed: false,
    content: {
      title: "Creating High-Converting Ad Creatives",
      description:
        "Learn how to create compelling ad creatives that stop the scroll and drive action. We'll cover images, videos, copy, and testing strategies.",
      learningObjectives: [
        "Designing eye-catching visuals",
        "Writing compelling ad copy",
        "Video ad best practices",
        "A/B testing creatives effectively",
      ],
      steps: [
        {
          title: "Visual Creative Best Practices",
          content:
            "Use high-quality, eye-catching images that stand out in the feed. Avoid stock photos when possible. Show your product in use or highlight the main benefit visually.",
          tips: "Test different image styles: lifestyle vs. product shots, bright vs. dark backgrounds, people vs. no people.",
        },
        {
          title: "Video Creative Strategy",
          content:
            "Videos often outperform static images. Keep videos short (15-30 seconds), hook viewers in the first 3 seconds, and include captions since many watch without sound.",
          tips: "Start with the most compelling part of your message. Don't bury the lead with long intros.",
        },
        {
          title: "Ad Copy That Converts",
          content:
            "Write copy that speaks directly to your audience's pain points and desires. Use clear, benefit-focused language and include a strong call-to-action.",
          tips: "Test different copy lengths: short and punchy vs. longer storytelling approaches.",
        },
        {
          title: "Creative Testing Framework",
          content:
            "Test one element at a time: image vs. image, headline vs. headline. Run tests for at least 3-7 days before making decisions. Look at cost per result, not just CTR.",
          tips: "Don't stop winning ads too early. Let them run until performance clearly declines.",
        },
      ],
    },
    survey: [
      {
        question: "How long should video ads typically be for best performance?",
        options: ["60-90 seconds", "15-30 seconds", "2-3 minutes", "5-10 seconds"],
        correct: 1,
      },
      {
        question: "What should you focus on in the first 3 seconds of a video ad?",
        options: [
          "Company introduction",
          "Product features",
          "Hook viewers with compelling content",
          "Contact information",
        ],
        correct: 2,
      },
      {
        question: "When testing ad creatives, what should you test?",
        options: ["Multiple elements at once", "One element at a time", "Only images", "Only copy"],
        correct: 1,
      },
    ],
  },
  {
    id: 5,
    title: "Budget Optimization",
    completed: false,
    content: {
      title: "Maximizing Your Ad Spend ROI",
      description:
        "Learn advanced budget optimization strategies to get the most out of every dollar spent on Facebook ads.",
      learningObjectives: [
        "Setting optimal daily vs. lifetime budgets",
        "Understanding bid strategies",
        "Campaign Budget Optimization (CBO)",
        "Scaling successful campaigns",
      ],
      steps: [
        {
          title: "Daily vs. Lifetime Budgets",
          content:
            "Daily budgets give you consistent daily spend, while lifetime budgets allow Facebook to optimize spend across the campaign duration. Use daily budgets for ongoing campaigns, lifetime for time-sensitive promotions.",
          tips: "Start with daily budgets when testing, then switch to lifetime budgets for proven campaigns.",
        },
        {
          title: "Bid Strategy Selection",
          content:
            "Choose between Lowest Cost (automatic bidding) and Cost Cap (manual bidding). Lowest Cost works best for most advertisers, especially when starting out.",
          tips: "Only use manual bidding when you have enough data to know your target cost per result.",
        },
        {
          title: "Campaign Budget Optimization (CBO)",
          content:
            "CBO automatically distributes budget across ad sets to get the best results. It's now the default setting and generally performs better than ad set level budgets.",
          tips: "When using CBO, set minimum spend amounts for ad sets you want to ensure get budget allocation.",
        },
        {
          title: "Scaling Strategies",
          content:
            "Scale successful campaigns by increasing budgets gradually (20-50% every 3-5 days) or by duplicating campaigns. Horizontal scaling (more campaigns) is often safer than vertical scaling (bigger budgets).",
          tips: "Don't increase budgets too quickly - it can disrupt Facebook's optimization and hurt performance.",
        },
      ],
    },
    survey: [
      {
        question: "What's the recommended budget increase when scaling successful campaigns?",
        options: ["Double the budget immediately", "20-50% every 3-5 days", "10% daily", "100% weekly"],
        correct: 1,
      },
      {
        question: "Which bid strategy is recommended for beginners?",
        options: ["Cost Cap", "Bid Cap", "Lowest Cost", "Target Cost"],
        correct: 2,
      },
      {
        question: "What does CBO stand for?",
        options: [
          "Cost Budget Optimization",
          "Campaign Budget Optimization",
          "Creative Budget Optimization",
          "Conversion Budget Optimization",
        ],
        correct: 1,
      },
    ],
  },
  {
    id: 6,
    title: "Analytics & Reporting",
    completed: false,
    content: {
      title: "Measuring and Optimizing Performance",
      description: "Learn how to analyze your Facebook ads performance and make data-driven optimization decisions.",
      learningObjectives: [
        "Understanding key Facebook ads metrics",
        "Setting up proper conversion tracking",
        "Creating custom reports",
        "Making optimization decisions based on data",
      ],
      steps: [
        {
          title: "Key Metrics to Track",
          content:
            "Focus on metrics that matter to your business: Cost Per Result, Return on Ad Spend (ROAS), Click-Through Rate (CTR), and Conversion Rate. Don't get distracted by vanity metrics like reach or impressions.",
          tips: "Set up custom columns in Ads Manager to see only the metrics that matter to your business goals.",
        },
        {
          title: "Conversion Tracking Setup",
          content:
            "Properly set up Facebook Pixel events to track the actions that matter to your business: purchases, leads, sign-ups, etc. Use the Events Manager to verify your tracking is working correctly.",
          tips: "Test your conversion tracking by completing the desired action yourself and checking if it appears in Events Manager.",
        },
        {
          title: "Attribution Windows",
          content:
            "Understand how Facebook attributes conversions. The default is 1-day view and 7-day click attribution. Adjust based on your customer journey length.",
          tips: "For higher-priced products with longer consideration periods, consider using longer attribution windows.",
        },
        {
          title: "Optimization Decisions",
          content:
            "Make changes based on statistical significance, not daily fluctuations. Wait for at least 50 conversions or 7 days of data before making major changes to successful campaigns.",
          tips: "Document all changes you make and their results. This helps you learn what works for your specific business.",
        },
      ],
    },
    survey: [
      {
        question: "What's the most important metric for measuring Facebook ads success?",
        options: ["Reach and Impressions", "Likes and Comments", "Cost Per Result and ROAS", "Click-Through Rate only"],
        correct: 2,
      },
      {
        question: "How long should you wait before making major changes to a campaign?",
        options: ["1 day", "At least 50 conversions or 7 days of data", "24 hours", "1 hour"],
        correct: 1,
      },
      {
        question: "What is the default Facebook attribution window?",
        options: [
          "1-day view and 1-day click",
          "7-day view and 7-day click",
          "1-day view and 7-day click",
          "30-day view and 30-day click",
        ],
        correct: 2,
      },
    ],
  },
]

export default function MetaFacebookAdsContent() {
  const [currentModule, setCurrentModule] = useState(1)
  const [completedModules, setCompletedModules] = useState<number[]>([])
  const [showSurvey, setShowSurvey] = useState(false)
  const [surveyCompleted, setSurveyCompleted] = useState<number[]>([])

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
      }
    } else {
      setShowSurvey(false)
      // User can retry the module
    }
  }

  const handlePreviousModule = () => {
    if (currentModule > 1) {
      setCurrentModule((prev) => prev - 1)
      setShowSurvey(false)
    }
  }

  if (showSurvey && currentModuleData) {
    return (
      <ModuleSurvey module={currentModuleData} onComplete={handleSurveyComplete} onBack={() => setShowSurvey(false)} />
    )
  }

  return (
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <Badge className="mb-4 bg-green-500 animate-pulse">Access Granted</Badge>
          <h1 className="text-4xl font-bold mb-4">Meta Facebook Ads Mastery</h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-6">Complete Tutorial & Resources</p>

          {/* Progress Bar */}
          <div className="max-w-md mx-auto mb-6">
            <div className="flex justify-between text-sm mb-2">
              <span>Course Progress</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        </div>

        {/* Tutorial Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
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

                {/* Navigation Buttons */}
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

          {/* Sidebar */}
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
                  Course Workbook
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start bg-transparent btn-hover">
                  <Download className="h-4 w-4 mr-2" />
                  Ad Templates
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start bg-transparent btn-hover">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Facebook Ads Manager
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start bg-transparent btn-hover">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Business Manager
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
          </div>
        </div>
      </div>
    </div>
  )
}
