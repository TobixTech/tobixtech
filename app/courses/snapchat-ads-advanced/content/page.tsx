"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, Circle, ArrowLeft, ArrowRight, Award, BookOpen, Target, Zap } from "lucide-react"
import Link from "next/link"
import { ModuleSurvey } from "@/components/module-survey"
import { FinalSurvey } from "@/components/final-survey"
import { CertificateGenerator } from "@/components/certificate-generator"

const courseModules = [
  {
    id: 1,
    title: "Snapchat Ads Manager Mastery",
    duration: "45 minutes",
    content: `
# Snapchat Ads Manager Mastery

## Introduction to Snapchat Advertising

Snapchat has over 750 million monthly active users, with 75% being Gen Z and Millennials. This makes it a powerful platform for reaching younger demographics.

## Setting Up Your Snapchat Ads Manager

### Step 1: Create Your Business Account
1. Go to ads.snapchat.com
2. Click "Get Started"
3. Enter your business information
4. Verify your email and phone number

### Step 2: Account Structure
- **Ad Account**: Top-level container for all campaigns
- **Campaigns**: Groups of ad sets with shared objectives
- **Ad Sets**: Groups of ads with shared targeting and budget
- **Ads**: Individual creative assets

## Campaign Objectives

### Awareness Objectives
- **Reach**: Maximize the number of people who see your ads
- **Video Views**: Drive video completions
- **Brand Awareness**: Increase brand recognition

### Consideration Objectives
- **Traffic**: Drive visits to your website
- **App Installs**: Increase mobile app downloads
- **Lead Generation**: Collect user information

### Conversion Objectives
- **Conversions**: Drive specific actions on your website
- **Catalog Sales**: Promote products from your catalog
- **Store Visits**: Drive foot traffic to physical locations

## Pro Tips for Snapchat Success

💡 **Tip 1**: Use vertical video format (9:16) for best performance
💡 **Tip 2**: Keep videos under 10 seconds for maximum engagement
💡 **Tip 3**: Include captions as 60% of users watch without sound
💡 **Tip 4**: Use bright, contrasting colors to stand out
💡 **Tip 5**: Test different creative formats regularly

## Targeting Options

### Demographics
- Age: 13-17, 18-24, 25-34, 35-44, 45-54, 55+
- Gender: All, Male, Female, Non-binary
- Location: Country, state, city, or custom radius

### Interests and Behaviors
- **Lifestyle**: Fitness enthusiasts, foodies, travelers
- **Shopping**: Fashion lovers, tech early adopters
- **Entertainment**: Music fans, gamers, sports fans

### Advanced Targeting
- **Lookalike Audiences**: Based on your customer data
- **Custom Audiences**: Upload customer lists
- **Pixel Audiences**: Retarget website visitors

## Budget and Bidding

### Budget Types
- **Daily Budget**: Amount spent per day
- **Lifetime Budget**: Total amount for campaign duration

### Bidding Strategies
- **Auto Bid**: Snapchat optimizes for best results
- **Target Cost**: Set target cost per result
- **Bid Cap**: Maximum amount per result

## Key Metrics to Track

### Awareness Metrics
- **Impressions**: Number of times ad was shown
- **Reach**: Unique users who saw your ad
- **CPM**: Cost per 1,000 impressions

### Engagement Metrics
- **Swipe Up Rate**: Percentage who swiped up
- **Video View Rate**: Percentage who watched video
- **Story Opens**: Opens of Snap Ads stories

### Conversion Metrics
- **Click-Through Rate (CTR)**: Clicks divided by impressions
- **Cost Per Click (CPC)**: Average cost per click
- **Conversion Rate**: Conversions divided by clicks
- **Return on Ad Spend (ROAS)**: Revenue divided by ad spend

## Common Mistakes to Avoid

❌ **Mistake 1**: Using horizontal video formats
❌ **Mistake 2**: Creating ads that look too polished
❌ **Mistake 3**: Ignoring Snapchat's young audience preferences
❌ **Mistake 4**: Not testing different creative variations
❌ **Mistake 5**: Setting budgets too low for proper optimization

## Advanced Optimization Techniques

### Creative Testing
1. Test 3-5 different creative variations
2. Run tests for at least 3-7 days
3. Analyze performance by demographic
4. Scale winning creatives

### Audience Optimization
1. Start with broader audiences
2. Let Snapchat's algorithm optimize
3. Create lookalike audiences from converters
4. Exclude converted users from awareness campaigns

### Budget Optimization
1. Start with campaign budget optimization
2. Allocate 80% budget to top performers
3. Test new audiences with 20% budget
4. Increase budgets gradually (20-50% daily)
    `,
    learningObjectives: [
      "Master Snapchat Ads Manager interface and navigation",
      "Understand campaign structure and objectives",
      "Learn targeting options and audience creation",
      "Implement budget and bidding strategies",
      "Track and analyze key performance metrics",
    ],
    quiz: [
      {
        question: "What percentage of Snapchat users are Gen Z and Millennials?",
        options: ["65%", "70%", "75%", "80%"],
        correct: 2,
      },
      {
        question: "What is the recommended video format for Snapchat ads?",
        options: ["16:9 Horizontal", "1:1 Square", "9:16 Vertical", "4:3 Standard"],
        correct: 2,
      },
      {
        question: "What is the ideal video length for maximum engagement?",
        options: ["Under 5 seconds", "Under 10 seconds", "Under 15 seconds", "Under 30 seconds"],
        correct: 1,
      },
    ],
  },
  {
    id: 2,
    title: "Creative Formats & Best Practices",
    duration: "40 minutes",
    content: `
# Creative Formats & Best Practices

## Snapchat Ad Formats Overview

Snapchat offers various ad formats designed to blend seamlessly with user-generated content while driving engagement and conversions.

## Snap Ads

### Single Image or Video Ads
- **Format**: 9:16 vertical orientation
- **Duration**: Up to 10 seconds for video
- **File Size**: Up to 32MB for video, 5MB for images
- **Resolution**: 1080x1920 pixels minimum

### Best Practices for Snap Ads
1. **Hook viewers in first 2 seconds**
2. **Use bright, contrasting colors**
3. **Include clear call-to-action**
4. **Keep text minimal and readable**
5. **Show product/service in action**

## Story Ads

### Multi-Snap Experience
Story Ads appear between user stories and can contain multiple Snaps (3-20 tiles).

### Story Ad Components
- **Snap 1**: Hook and introduce brand/product
- **Snap 2-3**: Showcase features/benefits
- **Final Snap**: Strong call-to-action

### Story Ad Best Practices
1. **Create narrative flow between Snaps**
2. **Use consistent branding throughout**
3. **Include interactive elements**
4. **End with compelling CTA**

## Collection Ads

### Product Showcase Format
Perfect for e-commerce brands wanting to showcase multiple products.

### Collection Ad Structure
- **Hero Image/Video**: Main creative asset
- **Product Tiles**: 4 product images below hero
- **Instant Storefront**: Full-screen shopping experience

### Collection Ad Optimization
1. **Use high-quality product images**
2. **Ensure fast loading times**
3. **Include pricing information**
4. **Use seasonal/trending products**

## Dynamic Ads

### Automated Product Promotion
Dynamic Ads automatically promote your products to people who have shown interest.

### Dynamic Ad Requirements
- **Product Catalog**: Upload product feed
- **Pixel Implementation**: Track user behavior
- **Audience Creation**: Define retargeting segments

### Dynamic Ad Benefits
- **Personalized**: Shows relevant products
- **Scalable**: Automatically creates ads
- **Efficient**: Reduces manual work
- **Performance**: Higher conversion rates

## AR Lenses (Advanced)

### Augmented Reality Experiences
AR Lenses allow users to interact with your brand through augmented reality.

### AR Lens Types
- **Face Lenses**: Overlay effects on user's face
- **World Lenses**: Place 3D objects in environment
- **Hand Tracking**: Interact with virtual objects

### AR Lens Best Practices
1. **Keep interactions simple**
2. **Ensure smooth performance**
3. **Include brand elements subtly**
4. **Test across different devices**

## Creative Testing Framework

### A/B Testing Strategy
Test one element at a time for clear insights.

### Elements to Test
- **Headlines**: Different value propositions
- **Images**: Product shots vs lifestyle
- **Videos**: Different hooks and lengths
- **CTAs**: Various action words
- **Colors**: Brand colors vs high contrast

### Testing Process
1. **Hypothesis**: What you expect to happen
2. **Variables**: What you're testing
3. **Duration**: Run for statistical significance
4. **Analysis**: Compare performance metrics
5. **Implementation**: Scale winning variations

## Platform-Specific Creative Guidelines

### Snapchat Creative Principles
1. **Authentic**: Look native to platform
2. **Immediate**: Grab attention quickly
3. **Personal**: Feel like friend's content
4. **Playful**: Use Snapchat's fun nature
5. **Mobile-First**: Designed for mobile viewing

### Technical Specifications

#### Video Ads
- **Aspect Ratio**: 9:16 (vertical)
- **Resolution**: 1080x1920 minimum
- **Duration**: 3-10 seconds recommended
- **File Size**: Up to 32MB
- **Format**: MP4, MOV

#### Image Ads
- **Aspect Ratio**: 9:16 (vertical)
- **Resolution**: 1080x1920 minimum
- **File Size**: Up to 5MB
- **Format**: JPG, PNG

#### Story Ads
- **Tiles**: 3-20 individual Snaps
- **Duration**: 10 seconds per tile
- **Navigation**: Tap to advance

## Creative Production Tips

### DIY Creative Production
1. **Use smartphone for authentic feel**
2. **Natural lighting works best**
3. **Keep editing minimal**
4. **Include captions for accessibility**
5. **Test on actual device before publishing**

### Professional Production
1. **Maintain authentic Snapchat aesthetic**
2. **Avoid overly polished look**
3. **Include user-generated content style**
4. **Focus on storytelling over selling**

## Performance Optimization

### Creative Performance Metrics
- **Swipe Up Rate**: Primary engagement metric
- **Video View Rate**: Completion percentage
- **Story Open Rate**: For Story Ads
- **Time Spent**: Engagement duration

### Optimization Strategies
1. **Refresh creatives every 3-7 days**
2. **Use 3-5 creative variations per ad set**
3. **Analyze performance by demographic**
4. **Scale top-performing creatives**
5. **Pause underperforming ads quickly**

## Seasonal Creative Strategies

### Holiday Campaigns
- **Back-to-School**: August-September
- **Halloween**: October
- **Black Friday/Cyber Monday**: November
- **Holiday Season**: December
- **New Year**: January

### Seasonal Best Practices
1. **Plan creative 4-6 weeks ahead**
2. **Use seasonal colors and themes**
3. **Include holiday-specific offers**
4. **Create urgency with limited-time deals**
5. **Test seasonal vs evergreen creative**
    `,
    learningObjectives: [
      "Master all Snapchat ad formats and specifications",
      "Implement creative best practices for maximum engagement",
      "Develop effective creative testing strategies",
      "Optimize creative performance using data insights",
      "Create platform-native content that resonates with users",
    ],
    quiz: [
      {
        question: "What is the recommended aspect ratio for Snapchat ads?",
        options: ["16:9", "1:1", "9:16", "4:3"],
        correct: 2,
      },
      {
        question: "How many tiles can a Story Ad contain?",
        options: ["3-10", "3-15", "3-20", "5-25"],
        correct: 2,
      },
      {
        question: "What is the maximum file size for Snapchat video ads?",
        options: ["16MB", "24MB", "32MB", "48MB"],
        correct: 2,
      },
    ],
  },
  {
    id: 3,
    title: "AR Lenses & Advanced Features",
    duration: "50 minutes",
    content: `
# AR Lenses & Advanced Features

## Introduction to Snapchat AR

Augmented Reality (AR) on Snapchat allows brands to create immersive, interactive experiences that blend digital content with the real world.

## Types of AR Lenses

### Face Lenses
Face Lenses use facial recognition to overlay digital effects on users' faces.

#### Face Lens Applications
- **Beauty/Cosmetics**: Virtual makeup try-ons
- **Fashion**: Virtual accessories (glasses, hats)
- **Entertainment**: Character transformations
- **Food & Beverage**: Branded face filters

#### Face Lens Best Practices
1. **Ensure smooth tracking across different face shapes**
2. **Test with various lighting conditions**
3. **Keep effects subtle for broad appeal**
4. **Include brand elements without overwhelming**
5. **Optimize for selfie-taking behavior**

### World Lenses
World Lenses place 3D objects and effects in the user's environment.

#### World Lens Applications
- **Retail**: Virtual product placement
- **Real Estate**: Virtual home staging
- **Automotive**: Car visualization
- **Travel**: Destination previews
- **Gaming**: Interactive AR games

#### World Lens Best Practices
1. **Design for various environments**
2. **Include clear interaction cues**
3. **Optimize for different device capabilities**
4. **Test ground plane detection**
5. **Consider lighting and shadows**

### Hand Tracking Lenses
Advanced lenses that recognize and track hand movements.

#### Hand Tracking Applications
- **Interactive Games**: Gesture-based gameplay
- **Product Demos**: Virtual product interaction
- **Educational**: Learning through interaction
- **Art & Creativity**: Digital drawing/sculpting

## Lens Studio Overview

### Getting Started with Lens Studio
Lens Studio is Snapchat's free desktop application for creating AR experiences.

#### Installation and Setup
1. Download from lensstudio.snapchat.com
2. Install on Windows or macOS
3. Sign in with Snapchat account
4. Complete tutorial projects

#### Lens Studio Interface
- **Objects Panel**: Scene hierarchy
- **Scene Panel**: 3D viewport
- **Inspector Panel**: Object properties
- **Resources Panel**: Assets and materials
- **Preview Panel**: Real-time testing

### Templates and Examples
Lens Studio provides templates for common use cases:

#### Face Templates
- **Face Mesh**: 3D face tracking
- **Face Stretch**: Face distortion effects
- **Makeup**: Virtual cosmetics
- **Sunglasses**: Virtual accessories

#### World Templates
- **Object Placement**: Place 3D objects
- **Ground Grid**: Floor plane detection
- **Marker Tracking**: Image-based AR
- **Hand Tracking**: Gesture recognition

## Creating Your First AR Lens

### Planning Your AR Experience
Before development, consider:

#### User Experience Goals
- **Engagement**: How long will users interact?
- **Sharing**: Will users share their creations?
- **Brand Integration**: How does it serve your brand?
- **Technical Feasibility**: What's possible with current tech?

#### Technical Requirements
- **Device Compatibility**: iOS vs Android capabilities
- **Performance**: Frame rate and battery usage
- **File Size**: Lens download size limits
- **Tracking Requirements**: Face, world, or hand tracking

### Development Process

#### Step 1: Concept and Storyboard
1. Define user journey
2. Sketch key interactions
3. Plan brand integration points
4. Consider sharing moments

#### Step 2: Asset Creation
1. **3D Models**: Create or source 3D assets
2. **Textures**: Design materials and textures
3. **Animations**: Plan movement and transitions
4. **Audio**: Consider sound effects (optional)

#### Step 3: Lens Studio Implementation
1. Choose appropriate template
2. Import 3D assets
3. Configure tracking settings
4. Add interactions and animations
5. Test across different scenarios

#### Step 4: Testing and Optimization
1. Test on multiple devices
2. Check performance metrics
3. Validate user experience
4. Optimize for file size
5. Ensure brand guidelines compliance

## Advanced AR Features

### Segmentation
Separate people from background for advanced effects.

#### Segmentation Applications
- **Background Replacement**: Virtual environments
- **Person Effects**: Isolate person for effects
- **Object Occlusion**: Hide objects behind people

### Machine Learning
Use ML models for advanced recognition and classification.

#### ML Applications
- **Object Recognition**: Identify real-world objects
- **Style Transfer**: Apply artistic styles
- **Pose Estimation**: Full body tracking
- **Sentiment Analysis**: Emotion recognition

### Physics Simulation
Add realistic physics to AR objects.

#### Physics Applications
- **Particle Systems**: Realistic particle effects
- **Collision Detection**: Objects interact with environment
- **Gravity Simulation**: Objects fall naturally
- **Cloth Simulation**: Realistic fabric movement

## Branded AR Lens Strategy

### Campaign Integration
AR Lenses work best as part of broader campaigns.

#### Campaign Types
- **Product Launches**: Interactive product reveals
- **Brand Awareness**: Memorable brand experiences
- **User-Generated Content**: Encourage sharing
- **Event Marketing**: Virtual event experiences

### Distribution Strategy

#### Organic Distribution
- **Snapcode**: QR-like code for lens access
- **Lens Carousel**: Featured in Snapchat's lens selection
- **Search**: Users find through keyword search
- **Sharing**: Users share lens with friends

#### Paid Distribution
- **Sponsored Lenses**: Promoted lens placement
- **Lens Ads**: Traditional ads that unlock lenses
- **Influencer Partnerships**: Creators promote lens
- **Cross-Platform**: Promote lens on other channels

## Measuring AR Lens Performance

### Key Metrics

#### Engagement Metrics
- **Opens**: Number of times lens was opened
- **Plays**: Number of times lens was used
- **Shares**: Number of Snaps shared with lens
- **Screenshots**: Number of photos taken

#### Reach Metrics
- **Unique Users**: Individual users who tried lens
- **Impressions**: Total lens exposures
- **Viral Coefficient**: Sharing rate per user
- **Retention**: Users who return to lens

#### Brand Metrics
- **Brand Recall**: Unaided brand awareness
- **Purchase Intent**: Likelihood to buy
- **Brand Sentiment**: Positive/negative feelings
- **Share of Voice**: Brand mention frequency

### Performance Optimization

#### Creative Optimization
1. **A/B Test Different Versions**: Test variations
2. **Analyze User Behavior**: Where do users drop off?
3. **Optimize for Sharing**: Make moments shareable
4. **Refresh Content**: Keep lens feeling new

#### Technical Optimization
1. **Reduce File Size**: Faster download times
2. **Improve Performance**: Smooth frame rates
3. **Enhance Tracking**: Better recognition accuracy
4. **Cross-Device Testing**: Ensure compatibility

## Future of AR Advertising

### Emerging Trends
- **Shopping Integration**: Direct purchase from AR
- **Location-Based AR**: Geo-targeted experiences
- **Multi-User AR**: Shared AR experiences
- **AI-Powered Personalization**: Adaptive content

### Preparing for the Future
1. **Stay Updated**: Follow Lens Studio updates
2. **Experiment Regularly**: Try new features
3. **Build AR Expertise**: Invest in team training
4. **Monitor Competitors**: Learn from others' successes
5. **Plan Long-Term**: AR as ongoing strategy

## Case Studies

### Beauty Brand Success
**Challenge**: Increase product trial and purchase intent
**Solution**: Virtual makeup try-on lens
**Results**: 
- 2.3M lens opens in first month
- 67% increase in product page visits
- 23% increase in online sales

### Fashion Retailer Campaign
**Challenge**: Drive awareness for new collection
**Solution**: Virtual clothing try-on experience
**Results**:
- 5.1M unique users engaged
- 89% completion rate
- 45% increase in brand searches

### Entertainment Property
**Challenge**: Promote movie release
**Solution**: Character transformation lens
**Results**:
- 12.7M lens plays
- 3.2M shares to Stories
- #1 trending lens for 2 weeks

## Getting Started Checklist

### Pre-Development
- [ ] Define clear objectives
- [ ] Research target audience preferences
- [ ] Plan brand integration strategy
- [ ] Allocate sufficient development time
- [ ] Prepare 3D assets and materials

### Development Phase
- [ ] Download and learn Lens Studio
- [ ] Start with template closest to vision
- [ ] Test frequently during development
- [ ] Optimize for performance
- [ ] Prepare submission materials

### Launch and Promotion
- [ ] Submit lens for review
- [ ] Create promotional content
- [ ] Plan influencer partnerships
- [ ] Set up tracking and analytics
- [ ] Prepare for ongoing optimization

### Post-Launch
- [ ] Monitor performance metrics
- [ ] Gather user feedback
- [ ] Plan creative refreshes
- [ ] Analyze ROI and learnings
- [ ] Plan next AR experience
    `,
    learningObjectives: [
      "Understand different types of AR lenses and their applications",
      "Master Lens Studio for creating custom AR experiences",
      "Develop strategic approach to branded AR campaigns",
      "Implement advanced AR features and optimization techniques",
      "Measure and optimize AR lens performance effectively",
    ],
    quiz: [
      {
        question: "What is Snapchat's desktop application for creating AR experiences?",
        options: ["AR Studio", "Lens Creator", "Lens Studio", "Snap Studio"],
        correct: 2,
      },
      {
        question: "Which type of lens overlays effects on users' faces?",
        options: ["World Lens", "Face Lens", "Hand Lens", "Object Lens"],
        correct: 1,
      },
      {
        question: "What is the primary metric for measuring lens engagement?",
        options: ["Downloads", "Opens", "Clicks", "Impressions"],
        correct: 1,
      },
    ],
  },
]

export default function SnapchatAdsContent() {
  const [currentModule, setCurrentModule] = useState(0)
  const [completedModules, setCompletedModules] = useState<number[]>([])
  const [showSurvey, setShowSurvey] = useState(false)
  const [showFinalSurvey, setShowFinalSurvey] = useState(false)
  const [showCertificate, setShowCertificate] = useState(false)

  const progress = (completedModules.length / courseModules.length) * 100

  const handleModuleComplete = () => {
    if (!completedModules.includes(currentModule)) {
      setCompletedModules([...completedModules, currentModule])
    }
    setShowSurvey(true)
  }

  const handleSurveyComplete = () => {
    setShowSurvey(false)
    if (currentModule < courseModules.length - 1) {
      setCurrentModule(currentModule + 1)
    } else {
      setShowFinalSurvey(true)
    }
  }

  const handleFinalSurveyComplete = () => {
    setShowFinalSurvey(false)
    setShowCertificate(true)
  }

  const currentModuleData = courseModules[currentModule]

  if (showCertificate) {
    return (
      <CertificateGenerator
        courseName="Snapchat Ads Advanced"
        studentName="Course Participant"
        completionDate={new Date().toLocaleDateString()}
        courseHours="2.25"
        onBack={() => setShowCertificate(false)}
      />
    )
  }

  if (showFinalSurvey) {
    return (
      <FinalSurvey
        courseName="Snapchat Ads Advanced"
        onComplete={handleFinalSurveyComplete}
        onBack={() => setShowFinalSurvey(false)}
      />
    )
  }

  if (showSurvey) {
    return (
      <ModuleSurvey module={currentModuleData} onComplete={handleSurveyComplete} onBack={() => setShowSurvey(false)} />
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 via-white to-yellow-100 dark:from-gray-900 dark:via-gray-800 dark:to-yellow-900/20">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Link href="/courses/snapchat-ads-advanced">
            <Button variant="outline" className="flex items-center gap-2 bg-transparent">
              <ArrowLeft className="w-4 h-4" />
              Back to Course
            </Button>
          </Link>
          <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
            <Target className="w-4 h-4 mr-1" />
            Snapchat Ads Advanced
          </Badge>
        </div>

        {/* Progress */}
        <Card className="mb-8 border-yellow-200 dark:border-yellow-800">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-yellow-600" />
                Course Progress
              </CardTitle>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {completedModules.length} of {courseModules.length} modules completed
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <Progress value={progress} className="mb-4" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {courseModules.map((module, index) => (
                <div
                  key={module.id}
                  className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                    index === currentModule
                      ? "border-yellow-300 bg-yellow-50 dark:border-yellow-600 dark:bg-yellow-900/20"
                      : completedModules.includes(index)
                        ? "border-green-300 bg-green-50 dark:border-green-600 dark:bg-green-900/20"
                        : "border-gray-200 bg-gray-50 dark:border-gray-600 dark:bg-gray-800"
                  }`}
                  onClick={() => setCurrentModule(index)}
                >
                  {completedModules.includes(index) ? (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  ) : (
                    <Circle className="w-5 h-5 text-gray-400" />
                  )}
                  <div>
                    <h4 className="font-medium text-sm">{module.title}</h4>
                    <p className="text-xs text-gray-600 dark:text-gray-400">{module.duration}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Current Module */}
        <Card className="mb-8 border-yellow-200 dark:border-yellow-800">
          <CardHeader className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10">
            <CardTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-yellow-600" />
              {currentModuleData.title}
            </CardTitle>
            <p className="text-sm text-gray-600 dark:text-gray-400">Duration: {currentModuleData.duration}</p>
          </CardHeader>
          <CardContent className="p-6">
            {/* Learning Objectives */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <Target className="w-5 h-5 text-yellow-600" />
                Learning Objectives
              </h3>
              <ul className="space-y-2">
                {currentModuleData.learningObjectives.map((objective, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span className="text-sm">{objective}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Module Content */}
            <div className="prose prose-sm max-w-none dark:prose-invert">
              <div className="whitespace-pre-wrap">{currentModuleData.content}</div>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between mt-8 pt-6 border-t">
              <Button
                variant="outline"
                onClick={() => setCurrentModule(Math.max(0, currentModule - 1))}
                disabled={currentModule === 0}
                className="flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Previous Module
              </Button>

              <Button
                onClick={handleModuleComplete}
                className="flex items-center gap-2 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600"
              >
                {currentModule === courseModules.length - 1 ? (
                  <>
                    Complete Course
                    <Award className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    Complete Module
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
