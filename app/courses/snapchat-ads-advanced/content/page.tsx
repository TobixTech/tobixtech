"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { ModuleSurvey } from "@/components/module-survey"
import { FinalSurvey } from "@/components/final-survey"
import { CertificateGenerator } from "@/components/certificate-generator"
import { CourseContentWithAI } from "@/components/course-content-with-ai"
import {
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Target,
  Camera,
  BarChart3,
  CheckCircle,
  Lock,
  Play,
  Eye,
} from "lucide-react"

const courseModules = [
  {
    id: 1,
    title: "Snapchat Ads Manager Fundamentals",
    icon: <Target className="h-6 w-6" />,
    duration: "45 min",
    lessons: 8,
    content: {
      overview: "Master the Snapchat Ads Manager interface and learn to set up your first campaigns effectively.",
      learningObjectives: [
        "Navigate Snapchat Ads Manager with confidence",
        "Set up business accounts and billing",
        "Understand campaign structure and objectives",
        "Create your first Snapchat ad campaign",
        "Implement proper tracking and measurement",
      ],
      sections: [
        {
          title: "Getting Started with Snapchat Ads",
          content: `
**Welcome to Snapchat Advertising!**

Snapchat is one of the most engaging social media platforms, especially popular among Gen Z and millennials. With over 375 million daily active users, it offers unique advertising opportunities through its innovative AR technology and highly engaged user base.

**Why Advertise on Snapchat?**

• **Young Audience**: 75% of users are between 13-34 years old
• **High Engagement**: Users spend an average of 30+ minutes daily on the platform
• **AR Innovation**: Leading platform for augmented reality advertising
• **Visual Storytelling**: Perfect for creative, visual brand campaigns
• **Less Competition**: Lower CPMs compared to Facebook and Instagram

**Key Snapchat Ad Formats:**

1. **Snap Ads**: Full-screen vertical video ads (3-180 seconds)
2. **Story Ads**: Ads that appear between user stories
3. **Collection Ads**: Showcase multiple products in a tappable format
4. **AR Lenses**: Interactive augmented reality experiences
5. **Commercials**: Non-skippable 6-second video ads

**Setting Up Your Business Account:**

1. Go to ads.snapchat.com
2. Click "Get Started" and choose "Business"
3. Enter your business information
4. Verify your email and phone number
5. Set up billing information
6. Accept Snapchat's advertising policies

**Pro Tip**: Always use a business email address and ensure your business information matches your legal business name for faster approval.
          `,
        },
        {
          title: "Snapchat Ads Manager Interface",
          content: `
**Navigating the Dashboard:**

The Snapchat Ads Manager is organized into several key sections:

**1. Campaign Level:**
- Set your advertising objective
- Define your budget and schedule
- Choose your target audience

**2. Ad Set Level:**
- Refine targeting options
- Set bid strategy and optimization
- Choose ad placements

**3. Ad Level:**
- Upload creative assets
- Write ad copy and headlines
- Add call-to-action buttons

**Main Dashboard Sections:**

**Campaigns Tab:**
- View all your campaigns at a glance
- Monitor performance metrics
- Pause, edit, or duplicate campaigns

**Assets Tab:**
- Manage your creative assets
- Upload videos, images, and audio
- Organize content by campaign or theme

**Audiences Tab:**
- Create and manage custom audiences
- Build lookalike audiences
- Import customer lists

**Events Tab:**
- Set up conversion tracking
- Monitor pixel events
- Analyze user actions

**Billing Tab:**
- View spending and invoices
- Update payment methods
- Set spending limits

**Key Metrics to Monitor:**

• **Impressions**: How many times your ad was shown
• **Swipe-Ups**: Users who swiped up on your ad
• **Video Views**: Complete or partial video views
• **Cost Per Swipe-Up**: Average cost for each swipe-up
• **ROAS**: Return on ad spend
• **Frequency**: Average times users saw your ad

**Pro Tip**: Use the "Columns" dropdown to customize which metrics you see. Focus on metrics that align with your campaign objectives.
          `,
        },
        {
          title: "Campaign Objectives and Structure",
          content: `
**Choosing the Right Campaign Objective:**

Snapchat offers several campaign objectives aligned with different business goals:

**Awareness Objectives:**
• **Reach**: Maximize the number of people who see your ad
• **Video Views**: Optimize for video view completion
• **Brand Awareness**: Increase brand recognition and recall

**Consideration Objectives:**
• **Website Visits**: Drive traffic to your website
• **App Installs**: Increase mobile app downloads
• **Lead Generation**: Collect user information through forms

**Conversion Objectives:**
• **Website Conversions**: Drive specific actions on your website
• **App Conversions**: Optimize for in-app actions
• **Catalog Sales**: Promote products from your catalog

**Campaign Structure Best Practices:**

**Campaign Naming Convention:**
Use a consistent naming structure like:
[Objective]_[Audience]_[Creative]_[Date]

Example: "Conversions_Lookalike_VideoAd_Jan2024"

**Budget Allocation:**
• Start with daily budgets for better control
• Use lifetime budgets for time-sensitive campaigns
• Allocate 80% budget to top-performing ad sets

**Ad Set Organization:**
• Create separate ad sets for different audiences
• Test different targeting options in separate ad sets
• Keep creative themes consistent within ad sets

**Creative Testing:**
• Test 3-5 different creatives per ad set
• Rotate creatives weekly to prevent ad fatigue
• Use Snapchat's Creative Tools for better performance

**Bidding Strategies:**

**Auto Bid**: Let Snapchat optimize your bids automatically
**Target Cost**: Set a target cost per result
• Set a maximum bid amount

**Pro Tip**: Start with Auto Bid for new campaigns, then switch to Target Cost once you have performance data.
          `,
        },
      ],
    },
    survey: [
      {
        question: "Which Snapchat ad format is a full-screen vertical video that can run 3–180 seconds?",
        options: ["Story Ads", "Snap Ads", "Collection Ads", "AR Lenses"],
        correct: 1,
      },
      {
        question: "What is the recommended bid strategy for brand-new Snapchat campaigns with no performance data?",
        options: ["Bid Cap", "Target Cost", "Auto Bid", "Lowest Cost with manual adjustments"],
        correct: 2,
      },
      {
        question: "Which naming convention is recommended for Snapchat campaigns?",
        options: [
          "Use random names so competitors can't reverse-engineer your strategy",
          "[Objective]_[Audience]_[Creative]_[Date]",
          "Just the product name",
          "Campaign-1, Campaign-2, Campaign-3",
        ],
        correct: 1,
      },
    ],
  },
  {
    id: 2,
    title: "Creative Formats & AR Lenses",
    icon: <Camera className="h-6 w-6" />,
    duration: "60 min",
    lessons: 10,
    content: {
      overview: "Learn to create compelling Snapchat ads and leverage AR technology for immersive brand experiences.",
      learningObjectives: [
        "Master all Snapchat ad formats and specifications",
        "Create engaging vertical video content",
        "Design and implement AR Lenses",
        "Optimize creative performance",
        "Use Snapchat's creative tools effectively",
      ],
      sections: [
        {
          title: "Snapchat Creative Specifications",
          content: `
**Video Ad Specifications:**

**Snap Ads (Single Video):**
• **Aspect Ratio**: 9:16 (vertical)
• **Resolution**: 1080 x 1920 pixels minimum
• **Duration**: 3-180 seconds (6-10 seconds recommended)
• **File Size**: Maximum 1GB
• **Format**: MP4, MOV, or AVI

**Story Ads:**
• **Aspect Ratio**: 9:16 (vertical)
• **Resolution**: 1080 x 1920 pixels
• **Duration**: 3-20 seconds
• **File Size**: Maximum 32MB
• **Format**: MP4 or MOV

**Image Ad Specifications:**

**Single Image Ads:**
• **Aspect Ratio**: 9:16 (vertical)
• **Resolution**: 1080 x 1920 pixels minimum
• **File Size**: Maximum 5MB
• **Format**: JPG or PNG

**Collection Ads:**
• **Main Image**: 1080 x 1920 pixels
• **Product Images**: 1080 x 1080 pixels
• **File Size**: Maximum 5MB per image
• **Format**: JPG or PNG

**Creative Best Practices:**

**Video Content Guidelines:**
• Start with a hook in the first 3 seconds
• Use bright, vibrant colors
• Include captions for sound-off viewing
• Show your product or service early
• End with a clear call-to-action

**Visual Design Tips:**
• Use vertical orientation (mobile-first)
• Keep text large and readable
• Maintain brand consistency
• Use high-contrast colors
• Avoid cluttered compositions

**Audio Considerations:**
• Include engaging background music
• Use clear voiceovers
• Add sound effects for emphasis
• Ensure audio quality is professional
• Consider sound-off viewing experience

**Pro Tip**: Snapchat users expect authentic, less polished content. Don't over-produce your ads - make them feel native to the platform.
          `,
        },
        {
          title: "AR Lens Creation and Strategy",
          content: `
**Introduction to Snapchat AR Lenses:**

AR Lenses are interactive augmented reality experiences that allow users to transform their appearance, environment, or interact with virtual objects. They're one of Snapchat's most engaging ad formats.

**Types of AR Lenses:**

**Face Lenses:**
• Transform user's face with effects
• Add virtual makeup, accessories, or animations
• Perfect for beauty, fashion, and entertainment brands

**World Lenses:**
• Place virtual objects in the real world
• Allow users to interact with 3D models
• Great for product demonstrations and experiences

**Hand Tracking Lenses:**
• Respond to hand movements and gestures
• Create interactive games and experiences
• Ideal for tech and gaming brands

**Body Tracking Lenses:**
• Track full body movement
• Enable virtual try-ons for clothing
• Perfect for fashion and fitness brands

**Creating AR Lenses with Lens Studio:**

**Step 1: Download Lens Studio**
• Free software from Snapchat
• Available for Mac and Windows
• Includes templates and tutorials

**Step 2: Choose a Template**
• Face Mask: Add textures to face
• Face Paint: Apply makeup effects
• 3D Object: Place objects in the world
• Hand Tracking: Create hand interactions

**Step 3: Customize Your Lens**
• Import your 3D models or textures
• Adjust lighting and materials
• Add animations and interactions
• Test on different devices

**Step 4: Submit for Review**
• Upload to Lens Studio
• Add metadata and descriptions
• Wait for Snapchat approval (1-7 days)
• Publish to your ad campaigns

**AR Lens Best Practices:**

**Design Principles:**
• Keep effects simple and intuitive
• Ensure good performance on all devices
• Make interactions obvious to users
• Include your brand elements subtly
• Test with different lighting conditions

**User Experience:**
• Provide clear instructions
• Make effects shareable and fun
• Consider different face shapes and skin tones
• Optimize for quick loading times
• Include a clear brand connection

**Measurement and Optimization:**
• Track lens opens and shares
• Monitor completion rates
• Analyze user-generated content
• A/B test different versions
• Iterate based on performance data

**Pro Tip**: The most successful AR Lenses are those that users want to share with friends. Focus on creating fun, shareable experiences rather than overly promotional content.
          `,
        },
        {
          title: "Creative Testing and Optimization",
          content: `
**Creative Testing Framework:**

**Testing Variables:**
• Video length (6s vs 15s vs 30s)
• Opening hooks (question vs statement vs visual)
• Call-to-action placement and wording
• Color schemes and visual styles
• Music and sound effects
• Text overlay vs voiceover

**A/B Testing Setup:**

**1. Hypothesis Formation:**
Create clear hypotheses for each test:
"Adding captions will increase completion rates by 15%"
"Using bright colors will improve click-through rates"

**2. Test Structure:**
• Test one variable at a time
• Run tests for at least 7 days
• Ensure statistical significance
• Use identical targeting for all variants

**3. Creative Variations:**
• Create 3-5 versions per test
• Maintain consistent branding
• Change only the variable being tested
• Use Snapchat's Creative Tools for quick variations

**Performance Analysis:**

**Key Creative Metrics:**
• **Video View Rate**: Percentage who watch your video
• **Completion Rate**: Users who watch to the end
• **Swipe-Up Rate**: Click-through rate for your CTA
• **Share Rate**: Users who share your content
• **Save Rate**: Users who save your Snap

**Creative Scoring System:**
Rate each creative on:
• Attention-grabbing (1-10)
• Brand clarity (1-10)
• Call-to-action strength (1-10)
• Overall engagement (1-10)
• Shareability factor (1-10)

**Optimization Strategies:**

**Weekly Creative Refresh:**
• Replace lowest-performing ads
• Test new hooks and formats
• Seasonal and trending content updates
• User-generated content integration

**Creative Fatigue Prevention:**
• Monitor frequency metrics
• Rotate creatives every 7-14 days
• Create seasonal variations
• Develop evergreen content library

**Snapchat Creative Tools:**

**Snap Publisher:**
• Create ads from existing content
• Add text, stickers, and effects
• Generate multiple variations quickly
• Optimize for Snapchat's format

**Creative Kit:**
• Access to Snapchat's creative assets
• Pre-made templates and layouts
• Brand-safe music library
• AR effect templates

**Video Creation Kit:**
• Turn static images into videos
• Add motion and transitions
• Include trending music
• Generate multiple formats

**Pro Tip**: The best-performing Snapchat ads feel native to the platform. Study organic Snapchat content and trending formats to inspire your creative strategy.
          `,
        },
      ],
    },
    survey: [
      {
        question: "What is the correct aspect ratio for a Snap Ad video?",
        options: ["1:1 (square)", "16:9 (landscape)", "9:16 (vertical)", "4:5 (portrait)"],
        correct: 2,
      },
      {
        question: "Which free tool does Snapchat provide for building AR Lenses?",
        options: ["Lens Studio", "Photoshop", "Spark AR", "Snap Publisher"],
        correct: 0,
      },
      {
        question: "How often should you rotate creatives to avoid ad fatigue on Snapchat?",
        options: ["Every day", "Every 7–14 days", "Once a quarter", "Only after a campaign ends"],
        correct: 1,
      },
    ],
  },
  {
    id: 3,
    title: "Advanced Targeting & Optimization",
    icon: <BarChart3 className="h-6 w-6" />,
    duration: "50 min",
    lessons: 9,
    content: {
      overview:
        "Master advanced targeting techniques and optimization strategies to maximize your Snapchat ad performance.",
      learningObjectives: [
        "Implement advanced audience targeting strategies",
        "Create and optimize custom audiences",
        "Use lookalike audiences effectively",
        "Master bid optimization techniques",
        "Analyze and improve campaign performance",
      ],
      sections: [
        {
          title: "Advanced Audience Targeting",
          content: `
**Snapchat Targeting Options:**

**Demographic Targeting:**
• **Age**: 13-17, 18-24, 25-34, 35-44, 45-54, 55+
• **Gender**: Male, Female, All
• **Location**: Country, state, city, postal code, radius
• **Language**: 15+ languages available
• **Device**: iOS, Android, specific models

**Interest-Based Targeting:**

**Lifestyle Categories:**
• Beauty & Fashion
• Entertainment & Media
• Food & Beverage
• Health & Fitness
• Shopping & Retail
• Sports & Outdoors
• Technology
• Travel & Transportation

**Behavioral Targeting:**
• App usage patterns
• Purchase behavior
• Content engagement
• Device upgrade cycles
• Travel patterns

**Advanced Targeting Strategies:**

**Layered Targeting:**
Combine multiple targeting options for precision:
• Age 18-34 + Beauty Interest + iOS Users
• Location + Income Level + Shopping Behavior
• Lookalike + Interest + Behavioral signals

**Exclusion Targeting:**
Exclude audiences to improve efficiency:
• Existing customers (for acquisition campaigns)
• Recent converters (to avoid over-targeting)
• Competitors' employees
• Irrelevant demographics

**Custom Audiences:**

**Customer List Upload:**
• Email addresses (hashed)
• Phone numbers (hashed)
• Mobile Advertiser IDs (MAIDs)
• Snapchat User IDs

**Website Visitors:**
• All website visitors
• Specific page visitors
• Time-based segments (7, 14, 30 days)
• Behavioral segments (cart abandoners, purchasers)

**App Activity:**
• App installers
• In-app event completers
• High-value users
• Retention cohorts

**Engagement Audiences:**
• Video viewers (25%, 50%, 75%, 95%)
• Profile visitors
• Ad engagers
• Lens users

**Pro Tip**: Start broad with targeting and use Snapchat's algorithm to find your best audiences, then create custom audiences based on high-performing segments.
          `,
        },
        {
          title: "Lookalike Audiences and Scaling",
          content: `
**Creating Effective Lookalike Audiences:**

**Source Audience Selection:**
**Best Source Audiences:**
• High-value customers (top 20% by revenue)
• Recent purchasers (last 30 days)
• Highly engaged users (multiple sessions)
• Long-term customers (6+ months)
• High lifetime value segments

**Audience Size Guidelines:**
• Minimum: 1,000 users for stable lookalikes
• Optimal: 10,000-50,000 users for best performance
• Maximum: 100,000+ users (may dilute quality)

**Lookalike Percentage Options:**
• **1%**: Most similar, smallest reach, highest quality
• **2-5%**: Balanced similarity and reach
• **6-10%**: Broader reach, lower similarity
• **10%+**: Maximum reach, lowest similarity

**Scaling Strategies:**

**Horizontal Scaling:**
• Create multiple lookalike percentages (1%, 3%, 5%)
• Test different source audiences
• Expand to new geographic markets
• Add complementary interest targeting

**Vertical Scaling:**
• Increase budgets on winning ad sets
• Raise bids for better auction performance
• Extend campaign duration
• Add more creative variations

**Campaign Budget Optimization (CBO):**
• Let Snapchat distribute budget automatically
• Let Snapchat distribute budget automatically
• Adjust based on performance data

**Geographic Expansion:**
• Start with English-speaking countries
• Expand to similar demographic markets
• Localize creative content and copy
• Adjust for cultural preferences

**Pro Tip**: Create lookalike audiences from your highest-value customers, not just your largest customer list. Quality over quantity always wins.
          `,
        },
        {
          title: "Bid Optimization and Performance Analysis",
          content: `
**Advanced Bidding Strategies:**

**Bid Strategy Selection:**

**Auto Bid (Recommended for Beginners):**
• Snapchat optimizes bids automatically
• Good for testing new audiences
• Requires minimal management
• Best for stable performance

**Target Cost:**
• Set target cost per result
• More predictable costs
• Good for budget planning
• Requires performance history

**Lowest Cost:**
• Maximize results within budget
• Can lead to cost fluctuations
• Best for volume campaigns
• Monitor closely for efficiency

**Bid Cap:**
• Set maximum bid amount
• Prevents overspending
• Good for competitive auctions
• May limit delivery volume

**Performance Analysis Framework:**

**Daily Monitoring:**
• Check spend pacing
• Monitor key metrics
• Identify performance anomalies
• Pause underperforming ads

**Weekly Analysis:**
• Compare week-over-week performance
• Analyze audience performance
• Review creative metrics
• Plan optimization actions

**Monthly Reviews:**
• Comprehensive performance analysis
• ROI and ROAS calculations
• Audience insights and trends
• Strategic planning adjustments

**Key Performance Indicators:**

**Efficiency Metrics:**
• Cost Per Mille (CPM)
• Cost Per Click (CPC)
• Cost Per Acquisition (CPA)
• Return on Ad Spend (ROAS)

**Engagement Metrics:**
• Click-Through Rate (CTR)
• Video View Rate (VVR)
• Completion Rate
• Engagement Rate

**Business Metrics:**
• Conversion Rate
• Average Order Value
• Customer Lifetime Value
• Revenue Attribution

**Optimization Techniques:**

**Audience Optimization:**
• Exclude converting audiences from prospecting
• Create suppression lists for recent customers
• Refresh lookalike source audiences monthly
• Test audience expansion options

**Creative Optimization:**
• Rotate creatives every 7-14 days
• Test new formats and styles
• Use dynamic creative optimization
• Implement user-generated content

**Bid Optimization:**
• Adjust bids based on performance data
• Use dayparting for optimal timing
• Implement device-specific bidding
• Test different optimization events

**Budget Optimization:**
• Reallocate budget to top performers
• Pause underperforming ad sets
• Scale successful campaigns gradually
• Maintain testing budget allocation

**Troubleshooting Common Issues:**

**Low Delivery:**
• Increase bid amounts
• Expand audience size
• Improve ad relevance score
• Check for policy violations

**High Costs:**
• Narrow audience targeting
• Improve creative quality
• Adjust bid strategy
• Exclude irrelevant audiences

**Low Engagement:**
• Test new creative formats
• Improve opening hooks
• Adjust targeting parameters
• Analyze competitor strategies

**Pro Tip**: Set up automated rules in Snapchat Ads Manager to pause ads that exceed your target CPA or have low engagement rates. This prevents budget waste while you're not actively monitoring.
          `,
        },
      ],
    },
    survey: [
      {
        question: "What is the recommended minimum source audience size for building a reliable Lookalike on Snapchat?",
        options: ["100 users", "1,000 users", "50,000 users", "1 million users"],
        correct: 1,
      },
      {
        question: "Which Lookalike percentage gives the highest similarity but the smallest reach?",
        options: ["10%", "5%", "1%", "25%"],
        correct: 2,
      },
      {
        question: "Which is a smart first optimization when your ads have low delivery?",
        options: [
          "Immediately pause the campaign",
          "Increase bid amounts and expand audience size",
          "Reduce daily budget by 90%",
          "Switch every campaign to Bid Cap",
        ],
        correct: 1,
      },
    ],
  },
]

export default function SnapchatAdsAdvancedContent() {
  const router = useRouter()
  const [currentModule, setCurrentModule] = useState(0)
  const [currentSection, setCurrentSection] = useState(0)
  const [completedModules, setCompletedModules] = useState<number[]>([])
  const [showSurvey, setShowSurvey] = useState(false)
  const [showFinalSurvey, setShowFinalSurvey] = useState(false)
  const [showCertificate, setShowCertificate] = useState(false)
  const [surveyAnswers, setSurveyAnswers] = useState<Record<string, any>>({})

  useEffect(() => {
    // Check if user has access
    const hasAccess = document.cookie.includes("course-access=snapchat-ads-advanced")
    if (!hasAccess) {
      router.push("/courses/snapchat-ads-advanced")
    }
  }, [router])

  const currentModuleData = courseModules[currentModule]
  const currentSectionData = currentModuleData.content.sections[currentSection]
  const totalSections = currentModuleData.content.sections.length
  const progress = ((currentSection + 1) / totalSections) * 100

  const handleNextSection = () => {
    if (currentSection < totalSections - 1) {
      setCurrentSection(currentSection + 1)
    } else {
      setShowSurvey(true)
    }
  }

  const handlePrevSection = () => {
    if (currentSection > 0) {
      setCurrentSection(currentSection - 1)
    }
  }

  const handleModuleComplete = (passed: boolean) => {
    if (!passed) {
      // Let the learner retry by returning to the module content
      setShowSurvey(false)
      return
    }

    const newCompletedModules = completedModules.includes(currentModule)
      ? completedModules
      : [...completedModules, currentModule]
    setCompletedModules(newCompletedModules)
    setShowSurvey(false)

    if (currentModule < courseModules.length - 1) {
      setCurrentModule(currentModule + 1)
      setCurrentSection(0)
    } else {
      setShowFinalSurvey(true)
    }
  }

  const handleFinalSurveyComplete = (answers: any) => {
    setSurveyAnswers({ ...surveyAnswers, final: answers })
    setShowFinalSurvey(false)
    setShowCertificate(true)
  }

  const handleModuleSelect = (moduleIndex: number) => {
    if (moduleIndex <= completedModules.length) {
      setCurrentModule(moduleIndex)
      setCurrentSection(0)
      setShowSurvey(false)
    }
  }

  if (showCertificate) {
    return (
      <CertificateGenerator
        courseName="Snapchat Ads Advanced"
        studentName="Course Participant"
        completionDate={new Date().toLocaleDateString()}
        courseId="snapchat-ads-advanced"
      />
    )
  }

  if (showFinalSurvey) {
    return <FinalSurvey courseName="Snapchat Ads Advanced" onComplete={handleFinalSurveyComplete} />
  }

  if (showSurvey) {
    return (
      <ModuleSurvey
        module={{
          id: currentModuleData.id,
          title: currentModuleData.title,
          survey: currentModuleData.survey,
        }}
        onComplete={handleModuleComplete}
        onBack={() => setShowSurvey(false)}
      />
    )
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
                onClick={() => router.push("/courses/snapchat-ads-advanced")}
                className="flex items-center text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
              >
                <ChevronLeft className="h-4 w-4 mr-2" />
                Back to Course
              </Button>
              <Badge
                variant="secondary"
                className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
              >
                Module {currentModule + 1} of {courseModules.length}
              </Badge>
            </div>

            <div className="text-center mb-6">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Snapchat Ads Advanced</h1>
              <p className="text-gray-600 dark:text-gray-300">
                Master Snapchat advertising with AR technology and advanced targeting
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
                  {courseModules.map((module, index) => (
                    <button
                      key={module.id}
                      onClick={() => handleModuleSelect(index)}
                      disabled={index > completedModules.length}
                      className={`w-full text-left p-3 rounded-lg transition-colors ${
                        index === currentModule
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
                          ) : index === currentModule ? (
                            <Play className="h-4 w-4 mr-2" />
                          ) : (
                            <Lock className="h-4 w-4 mr-2" />
                          )}
                          <div>
                            <div className="font-medium text-sm">{module.title}</div>
                            <div className="text-xs opacity-75">
                              {module.lessons} lessons • {module.duration}
                            </div>
                          </div>
                        </div>
                        {module.icon}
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
                        {currentModuleData.icon}
                        <span className="ml-2">{currentModuleData.title}</span>
                      </CardTitle>
                      <p className="mt-2 opacity-90">{currentModuleData.content.overview}</p>
                    </div>
                    <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
                      {currentModuleData.duration}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="mb-6">
                    <h3 className="font-semibold text-lg mb-3">Learning Objectives</h3>
                    <ul className="space-y-2">
                      {currentModuleData.content.learningObjectives.map((objective, index) => (
                        <li key={index} className="flex items-start">
                          <Target className="h-4 w-4 mr-2 mt-1 text-yellow-500 flex-shrink-0" />
                          <span className="text-gray-700 dark:text-gray-300">{objective}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Separator />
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
