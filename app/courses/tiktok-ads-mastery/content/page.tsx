"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { ModuleSurvey } from "@/components/module-survey"
import { CheckCircle, BookOpen, AlertCircle, Lightbulb, TrendingUp } from "lucide-react"

const modules = [
  {
    id: 1,
    title: "Module 1: TikTok Ads Platform Overview",
    content: {
      title: "Understanding TikTok's Advertising Ecosystem",
      description:
        "Master the fundamentals of TikTok advertising and understand how it differs from other social platforms",
      learningObjectives: [
        "Navigate TikTok Ads Manager interface",
        "Understand TikTok's unique user behavior",
        "Learn about different ad formats and placements",
        "Set up your TikTok Business account properly",
      ],
      steps: [
        {
          title: "TikTok Ads Manager Setup",
          content:
            "Start by creating your TikTok for Business account and familiarizing yourself with the Ads Manager interface. Unlike Facebook or Google, TikTok's platform is designed for mobile-first, short-form video content.",
          tips: "Always use a business email when setting up your account - this helps with verification and support.",
        },
        {
          title: "Understanding TikTok's Algorithm",
          content:
            "TikTok's algorithm prioritizes engagement, completion rates, and user interaction. Your ads need to feel native to the platform and encourage immediate engagement within the first 3 seconds.",
          tips: "Study organic TikTok content in your niche to understand what resonates with users.",
        },
        {
          title: "Ad Format Selection",
          content:
            "Choose from In-Feed Ads, Spark Ads, TopView, and Branded Hashtag Challenges. Each format serves different campaign objectives and audience engagement levels.",
          tips: "Start with In-Feed Ads for testing - they're the most cost-effective and versatile format.",
        },
      ],
    },
    survey: [
      {
        question: "What is the most important factor for TikTok ad success?",
        options: [
          "High production value",
          "Native, engaging content that fits the platform",
          "Celebrity endorsements",
          "Long detailed descriptions",
        ],
        correct: 1,
      },
      {
        question: "How long do you have to capture attention on TikTok?",
        options: ["10 seconds", "30 seconds", "3 seconds", "1 minute"],
        correct: 2,
      },
    ],
  },
  {
    id: 2,
    title: "Module 2: Audience Research & Targeting",
    content: {
      title: "Advanced TikTok Audience Targeting Strategies",
      description:
        "Learn to identify and target your ideal audience using TikTok's unique demographic and behavioral data",
      learningObjectives: [
        "Use TikTok's audience insights effectively",
        "Create detailed buyer personas for TikTok",
        "Implement interest and behavior targeting",
        "Set up custom and lookalike audiences",
      ],
      steps: [
        {
          title: "Demographic Analysis",
          content:
            "TikTok's audience skews younger (16-34), but don't overlook older demographics who are increasingly active. Analyze your target market's TikTok usage patterns and content preferences.",
          tips: "Use TikTok's Audience Insights tool to understand when your audience is most active.",
        },
        {
          title: "Interest-Based Targeting",
          content:
            "TikTok offers unique interest categories based on user interactions, hashtag engagement, and content consumption. Layer multiple interests for precise targeting without making audiences too narrow.",
          tips: "Start broad with interests, then narrow down based on performance data.",
        },
        {
          title: "Custom Audience Creation",
          content:
            "Upload customer lists, create website visitors audiences, and build engagement-based audiences from your TikTok content. These warm audiences typically convert better than cold traffic.",
          tips: "Ensure your pixel is properly installed before creating website-based audiences.",
        },
      ],
    },
    survey: [
      {
        question: "What's the primary age range of TikTok users?",
        options: ["13-18 years old", "16-34 years old", "25-45 years old", "35-55 years old"],
        correct: 1,
      },
      {
        question: "What should you do when starting with interest targeting?",
        options: [
          "Use very specific, narrow interests",
          "Start broad, then narrow based on performance",
          "Only use demographic targeting",
          "Copy competitors' targeting exactly",
        ],
        correct: 1,
      },
    ],
  },
  {
    id: 3,
    title: "Module 3: Creative Content Strategy",
    content: {
      title: "Creating Viral-Worthy Ad Content",
      description: "Master the art of creating engaging, native-feeling ad content that drives results on TikTok",
      learningObjectives: [
        "Develop content that feels native to TikTok",
        "Use trending sounds and effects strategically",
        "Create compelling hooks and calls-to-action",
        "Optimize video content for mobile viewing",
      ],
      steps: [
        {
          title: "Native Content Creation",
          content:
            "Your ads should look and feel like organic TikTok content. Use vertical video (9:16), authentic lighting, and casual presentation styles. Avoid overly polished, traditional advertising approaches.",
          tips: "Study top-performing organic content in your niche and adapt those styles for your ads.",
        },
        {
          title: "Hook Development",
          content:
            "The first 3 seconds determine your ad's success. Start with a compelling question, surprising statement, or visual that immediately grabs attention. Test multiple hooks for the same content.",
          tips: "Create at least 5 different hooks for each piece of content to test what resonates best.",
        },
        {
          title: "Trending Elements Integration",
          content:
            "Incorporate trending sounds, hashtags, and effects to increase your content's discoverability. However, ensure trends align with your brand and message.",
          tips: "Use TikTok's Creative Center to identify trending elements relevant to your industry.",
        },
      ],
    },
    survey: [
      {
        question: "What's the ideal video format for TikTok ads?",
        options: ["16:9 horizontal", "1:1 square", "9:16 vertical", "4:3 standard"],
        correct: 2,
      },
      {
        question: "How long should your hook be to capture attention?",
        options: ["10 seconds", "3 seconds", "30 seconds", "1 minute"],
        correct: 1,
      },
    ],
  },
  {
    id: 4,
    title: "Module 4: Campaign Setup & Optimization",
    content: {
      title: "Building High-Performance TikTok Ad Campaigns",
      description: "Learn to structure, launch, and optimize TikTok ad campaigns for maximum ROI and engagement",
      learningObjectives: [
        "Set up campaign structure for optimal performance",
        "Choose the right bidding strategies",
        "Implement proper tracking and attribution",
        "Optimize campaigns based on performance data",
      ],
      steps: [
        {
          title: "Campaign Structure Setup",
          content:
            "Organize your campaigns by objective (awareness, traffic, conversions), ad groups by audience, and ads by creative variations. This structure allows for better optimization and budget allocation.",
          tips: "Start with 3-5 ad groups per campaign and 2-3 ads per ad group for proper testing.",
        },
        {
          title: "Budget and Bidding Strategy",
          content:
            "Begin with automatic bidding to let TikTok's algorithm optimize for your objective. Set daily budgets at the campaign level and allow for at least 50 conversions per week for proper optimization.",
          tips: "Allocate 80% of budget to winning ad groups and 20% to testing new audiences and creatives.",
        },
        {
          title: "Tracking Implementation",
          content:
            "Install TikTok Pixel correctly and set up conversion events. Use TikTok Events Manager to track key actions like purchases, sign-ups, and app installs for accurate attribution.",
          tips: "Test your pixel implementation before launching campaigns to ensure accurate tracking.",
        },
      ],
    },
    survey: [
      {
        question: "What's the recommended campaign structure for TikTok ads?",
        options: [
          "One campaign with all audiences mixed",
          "Separate campaigns by objective, ad groups by audience",
          "One ad group with multiple objectives",
          "Random structure doesn't matter",
        ],
        correct: 1,
      },
      {
        question: "How many conversions per week do you need for proper optimization?",
        options: ["10 conversions", "25 conversions", "50 conversions", "100 conversions"],
        correct: 2,
      },
    ],
  },
  {
    id: 5,
    title: "Module 5: Advanced Bidding Strategies",
    content: {
      title: "Mastering TikTok's Bidding Options",
      description: "Understand and implement advanced bidding strategies to maximize your campaign performance and ROI",
      learningObjectives: [
        "Choose optimal bidding strategies for different objectives",
        "Understand cost cap vs bid cap strategies",
        "Implement value-based bidding for e-commerce",
        "Scale campaigns while maintaining efficiency",
      ],
      steps: [
        {
          title: "Bidding Strategy Selection",
          content:
            "Choose between Lowest Cost, Cost Cap, and Bid Cap based on your campaign maturity and goals. New campaigns should start with Lowest Cost, then transition to Cost Cap once you have performance data.",
          tips: "Only use Bid Cap when you have extensive historical data and need precise cost control.",
        },
        {
          title: "Value-Based Optimization",
          content:
            "For e-commerce campaigns, use Value Optimization to focus on high-value customers rather than just conversion volume. This requires proper revenue tracking through your pixel setup.",
          tips: "Ensure your product catalog is connected and revenue values are accurately passed to TikTok.",
        },
        {
          title: "Scaling Strategies",
          content:
            "Scale successful campaigns by increasing budgets gradually (20-50% every 3-5 days), duplicating winning ad groups, and expanding to similar audiences. Monitor performance closely during scaling.",
          tips: "Never increase budgets by more than 50% at once - this can disrupt the algorithm's learning.",
        },
      ],
    },
    survey: [
      {
        question: "Which bidding strategy should new campaigns start with?",
        options: ["Bid Cap", "Cost Cap", "Lowest Cost", "Manual bidding"],
        correct: 2,
      },
      {
        question: "What's the maximum budget increase recommended when scaling?",
        options: ["100% increase", "50% increase", "25% increase", "10% increase"],
        correct: 1,
      },
    ],
  },
  {
    id: 6,
    title: "Module 6: Analytics & Performance Tracking",
    content: {
      title: "Advanced TikTok Ads Analytics and Optimization",
      description:
        "Master TikTok's analytics tools and learn to make data-driven decisions for continuous campaign improvement",
      learningObjectives: [
        "Navigate TikTok Ads Manager reporting",
        "Set up custom attribution windows",
        "Analyze creative performance metrics",
        "Create actionable optimization strategies",
      ],
      steps: [
        {
          title: "Key Metrics Analysis",
          content:
            "Focus on CTR (click-through rate), CVR (conversion rate), CPC (cost per click), and ROAS (return on ad spend). TikTok-specific metrics like Video View Rate and Average Watch Time are crucial for creative optimization.",
          tips: "A good TikTok CTR is above 1.5%, and Video View Rate should be above 6% for engaging content.",
        },
        {
          title: "Attribution Window Setup",
          content:
            "Configure attribution windows based on your customer journey length. Most e-commerce brands use 7-day click, 1-day view, while longer sales cycles may need 28-day attribution windows.",
          tips: "Compare TikTok's attribution data with your Google Analytics to understand the full customer journey.",
        },
        {
          title: "Creative Performance Optimization",
          content:
            "Regularly analyze which creative elements drive the best performance. Look at hook effectiveness, video completion rates, and engagement metrics to inform future content creation.",
          tips: "Create a creative testing framework to systematically test different elements like hooks, CTAs, and visual styles.",
        },
      ],
    },
    survey: [
      {
        question: "What's considered a good CTR for TikTok ads?",
        options: ["Above 0.5%", "Above 1.0%", "Above 1.5%", "Above 2.0%"],
        correct: 2,
      },
      {
        question: "What attribution window is recommended for most e-commerce brands?",
        options: [
          "1-day click, 1-day view",
          "7-day click, 1-day view",
          "28-day click, 28-day view",
          "1-day click only",
        ],
        correct: 1,
      },
    ],
  },
]

export default function TikTokAdsContent() {
  const [currentModule, setCurrentModule] = useState(0)
  const [completedModules, setCompletedModules] = useState<number[]>([])
  const [showSurvey, setShowSurvey] = useState(false)

  const handleModuleComplete = (moduleId: number) => {
    if (!completedModules.includes(moduleId)) {
      setCompletedModules([...completedModules, moduleId])
    }
    setShowSurvey(false)

    if (currentModule < modules.length - 1) {
      setCurrentModule(currentModule + 1)
    }
  }

  const progress = (completedModules.length / modules.length) * 100

  return (
    <div className="min-h-screen pt-16 bg-gradient-to-br from-pink-50 to-purple-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Course Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <TrendingUp className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">TikTok Ads Mastery</h1>
          <div className="flex items-center justify-center gap-4 mb-6">
            <Badge variant="secondary">
              Module {currentModule + 1} of {modules.length}
            </Badge>
            <Badge variant="secondary">{completedModules.length} Completed</Badge>
          </div>
          <div className="max-w-md mx-auto">
            <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
              <span>Progress</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        </div>

        {/* Module Navigation */}
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {modules.map((module, index) => (
            <Button
              key={module.id}
              variant={currentModule === index ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setCurrentModule(index)
                setShowSurvey(false)
              }}
              className="flex items-center gap-2"
            >
              {completedModules.includes(module.id) && <CheckCircle className="h-4 w-4 text-green-500" />}
              Module {module.id}
            </Button>
          ))}
        </div>

        {/* Current Module Content */}
        {!showSurvey ? (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-6 w-6 text-pink-500" />
                {modules[currentModule].title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-xl font-semibold mb-2">{modules[currentModule].content.title}</h3>
                <p className="text-gray-600 dark:text-gray-300 mb-4">{modules[currentModule].content.description}</p>
              </div>

              <div>
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-orange-500" />
                  Learning Objectives
                </h4>
                <ul className="space-y-2">
                  {modules[currentModule].content.learningObjectives.map((objective, index) => (
                    <li key={index} className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      {objective}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-6">
                {modules[currentModule].content.steps.map((step, index) => (
                  <div key={index} className="border-l-4 border-pink-500 pl-4">
                    <h5 className="font-semibold text-lg mb-2">{step.title}</h5>
                    <p className="text-gray-700 dark:text-gray-300 mb-3">{step.content}</p>
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Lightbulb className="h-4 w-4 text-yellow-600" />
                        <span className="font-medium text-yellow-800 dark:text-yellow-200">Pro Tip</span>
                      </div>
                      <p className="text-yellow-700 dark:text-yellow-300 text-sm">{step.tips}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-between pt-6">
                <Button
                  variant="outline"
                  onClick={() => {
                    if (currentModule > 0) {
                      setCurrentModule(currentModule - 1)
                    }
                  }}
                  disabled={currentModule === 0}
                >
                  Previous Module
                </Button>

                <Button
                  onClick={() => setShowSurvey(true)}
                  className="bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600"
                >
                  Take Module Quiz
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <ModuleSurvey
            module={modules[currentModule]}
            onComplete={() => handleModuleComplete(modules[currentModule].id)}
            onBack={() => setShowSurvey(false)}
          />
        )}
      </div>
    </div>
  )
}
