"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, Lock, Play, BookOpen } from "lucide-react"
import { ModuleSurvey } from "@/components/module-survey"
import { CourseContentWithAI } from "@/components/course-content-with-ai"

const modules = [
  {
    id: 1,
    title: "Google Ads Account Setup & Basics",
    content: `
# Google Ads Account Setup & Basics

## What You'll Learn
- How to create and set up your Google Ads account safely
- Understanding Google Ads interface and navigation
- Account structure and organization best practices
- Billing setup and budget management

## Step-by-Step Setup Guide

### Step 1: Creating Your Google Ads Account
**DO:**
- Use a business email address for professional credibility
- Choose the right account type (Individual vs Business)
- Verify your business information accurately
- Set up proper billing information from the start

**DON'T:**
- Use personal email for business advertising
- Skip the verification process
- Ignore billing alerts and notifications
- Create multiple accounts unnecessarily

### Step 2: Account Structure Setup
**DO:**
- Organize campaigns by product/service categories
- Use clear, descriptive naming conventions
- Set up conversion tracking from day one
- Link Google Analytics for better insights

**DON'T:**
- Create messy, unorganized campaign structures
- Use confusing or generic campaign names
- Forget to set up conversion tracking
- Ignore audience insights and demographics

### Step 3: Initial Settings Configuration
**DO:**
- Set appropriate time zones and currency
- Configure ad scheduling based on your business hours
- Set up location targeting accurately
- Enable relevant ad extensions

**DON'T:**
- Use wrong time zones or currency settings
- Run ads 24/7 without testing optimal times
- Target too broad or too narrow locations
- Ignore ad extensions opportunities

## Pro Tips for Success
1. **Start Small**: Begin with a modest budget to test and learn
2. **Quality Score Matters**: Focus on relevance and user experience
3. **Mobile-First**: Ensure your ads and landing pages are mobile-optimized
4. **Track Everything**: Set up proper tracking and measurement tools

## Common Mistakes to Avoid
- Rushing the setup process
- Not understanding your target audience
- Setting unrealistic budgets or expectations
- Ignoring Google's policy guidelines

## Knowledge Check
After completing this module, you should understand:
- How to properly set up a Google Ads account
- The importance of account structure and organization
- Basic navigation and interface elements
- Initial configuration best practices
    `,
    survey: {
      questions: [
        {
          question: "What type of email should you use for your Google Ads account?",
          options: ["Personal email", "Business email", "Any email", "Temporary email"],
          correct: 1,
        },
        {
          question: "What should you set up from day one in your Google Ads account?",
          options: ["Conversion tracking", "Multiple campaigns", "Maximum budget", "All ad types"],
          correct: 0,
        },
        {
          question: "What's important when naming your campaigns?",
          options: ["Use generic names", "Use clear, descriptive names", "Use numbers only", "Names don't matter"],
          correct: 1,
        },
      ],
    },
  },
  {
    id: 2,
    title: "Search & Display Campaigns",
    content: `
# Search & Display Campaigns

## Understanding Campaign Types

### Search Campaigns
Search campaigns show your ads when people search for keywords related to your business on Google.

**DO:**
- Research keywords thoroughly using Google Keyword Planner
- Create tightly themed ad groups (5-20 keywords per group)
- Write compelling ad copy that matches search intent
- Use negative keywords to filter out irrelevant traffic

**DON'T:**
- Bid on overly broad or expensive keywords initially
- Create ad groups with hundreds of keywords
- Write generic ad copy that doesn't match keywords
- Ignore negative keyword opportunities

### Display Campaigns
Display campaigns show visual ads across Google's network of websites and apps.

**DO:**
- Create eye-catching, professional visual ads
- Use audience targeting to reach the right people
- Test different ad formats and sizes
- Set appropriate frequency caps to avoid ad fatigue

**DON'T:**
- Use low-quality or pixelated images
- Target too broadly without audience refinement
- Ignore ad placement performance
- Overwhelm users with too many ad impressions

## Campaign Setup Best Practices

### Search Campaign Setup
1. **Keyword Research**
   - Use Google Keyword Planner
   - Analyze competitor keywords
   - Focus on buyer-intent keywords
   - Include long-tail variations

2. **Ad Group Structure**
   - Group similar keywords together
   - Create specific ad copy for each group
   - Use keyword insertion when appropriate
   - Test multiple ad variations

3. **Bidding Strategy**
   - Start with manual CPC for control
   - Set realistic bid amounts
   - Monitor and adjust based on performance
   - Consider automated bidding once you have data

### Display Campaign Setup
1. **Audience Targeting**
   - Define your ideal customer profile
   - Use demographic and interest targeting
   - Create custom audiences based on website visitors
   - Test different audience combinations

2. **Creative Development**
   - Follow Google's image quality guidelines
   - Create multiple ad sizes (responsive display ads)
   - Include clear call-to-action buttons
   - Test different messaging approaches

## Performance Optimization

### Key Metrics to Monitor
- **Search Campaigns**: CTR, Quality Score, Conversion Rate, CPA
- **Display Campaigns**: CTR, Viewability, Conversion Rate, Brand Awareness

### Optimization Strategies
**DO:**
- Monitor performance daily for the first week
- Pause underperforming keywords/placements
- Increase bids on high-performing elements
- A/B test ad copy and creatives regularly

**DON'T:**
- Make changes too frequently (wait for statistical significance)
- Pause campaigns without analyzing the data
- Ignore mobile performance differences
- Set and forget your campaigns

## Pro Tips
1. **Quality Score**: Focus on relevance between keywords, ads, and landing pages
2. **Ad Extensions**: Use all relevant extensions to improve ad visibility
3. **Landing Page Experience**: Ensure fast loading and mobile-friendly pages
4. **Seasonal Adjustments**: Adjust bids and budgets based on seasonal trends
    `,
    survey: {
      questions: [
        {
          question: "How many keywords should you typically have per ad group?",
          options: ["1-5 keywords", "5-20 keywords", "50-100 keywords", "As many as possible"],
          correct: 1,
        },
        {
          question: "What should you do with underperforming keywords?",
          options: ["Increase bids", "Pause them", "Ignore them", "Add more similar keywords"],
          correct: 1,
        },
        {
          question: "What's important for Display campaign success?",
          options: ["Using any images", "Audience targeting", "Bidding high", "Running 24/7"],
          correct: 1,
        },
      ],
    },
  },
  {
    id: 3,
    title: "YouTube & Shopping Ads",
    content: `
# YouTube & Shopping Ads

## YouTube Advertising Mastery

### Understanding YouTube Ad Formats

**Video Ad Types:**
1. **Skippable In-Stream Ads** (TrueView)
2. **Non-Skippable In-Stream Ads**
3. **Video Discovery Ads**
4. **Bumper Ads** (6 seconds)
5. **Masthead Ads**

### YouTube Campaign Setup

**DO:**
- Create engaging video content that provides value
- Hook viewers in the first 5 seconds
- Include clear call-to-actions
- Target specific audiences and interests
- Use compelling thumbnails for discovery ads

**DON'T:**
- Create boring or overly promotional content
- Ignore mobile viewing experience
- Use poor audio quality
- Target too broadly initially
- Forget to include captions/subtitles

### Video Content Best Practices

**Content Strategy:**
1. **Educational Content**: How-to videos, tutorials, tips
2. **Behind-the-Scenes**: Show your business process
3. **Customer Testimonials**: Social proof and credibility
4. **Product Demonstrations**: Show your product in action

**Technical Requirements:**
- **Resolution**: Minimum 720p, preferably 1080p
- **Aspect Ratio**: 16:9 for most placements
- **File Format**: MP4, MOV, AVI, WMV
- **Duration**: 15-30 seconds for skippable, 6 seconds for bumper

## Google Shopping Ads

### Shopping Campaign Setup

**Prerequisites:**
- Google Merchant Center account
- Product feed with accurate information
- Verified and claimed website
- Compliance with Google Shopping policies

**DO:**
- Optimize product titles with relevant keywords
- Use high-quality product images
- Include accurate pricing and availability
- Set up proper product categories
- Monitor and update your product feed regularly

**DON'T:**
- Use misleading product information
- Upload low-quality or watermarked images
- Ignore product feed errors
- Set unrealistic shipping information
- Violate Google's shopping policies

### Product Feed Optimization

**Essential Product Attributes:**
1. **Title**: Include brand, product type, key features
2. **Description**: Detailed, accurate product information
3. **Images**: High-resolution, multiple angles
4. **Price**: Competitive and accurate pricing
5. **Availability**: Real-time inventory status

**Advanced Optimization:**
- Use custom labels for better campaign organization
- Implement promotional pricing strategies
- Optimize for seasonal trends
- Include GTIN/MPN when available

## Campaign Management Strategies

### YouTube Campaigns
**Targeting Options:**
- **Demographics**: Age, gender, parental status
- **Interests**: Affinity and in-market audiences
- **Behaviors**: Purchase behavior, device usage
- **Custom Audiences**: Website visitors, customer lists

**Bidding Strategies:**
- **CPV (Cost Per View)**: Pay when someone watches
- **CPM (Cost Per Mille)**: Pay per 1000 impressions
- **CPA (Cost Per Acquisition)**: Pay per conversion

### Shopping Campaigns
**Campaign Types:**
- **Standard Shopping**: Manual bid management
- **Smart Shopping**: Automated bidding and targeting
- **Performance Max**: Cross-channel automation

**Optimization Tactics:**
- Segment products by performance
- Adjust bids based on device and location
- Use negative keywords to filter traffic
- Monitor competitor pricing

## Performance Monitoring

### YouTube Metrics
- **View Rate**: Percentage of impressions that resulted in views
- **Average CPV**: Cost per view
- **Earned Actions**: Likes, shares, subscribes
- **Conversion Rate**: Views that led to conversions

### Shopping Metrics
- **Impression Share**: How often your ads show
- **Click-Through Rate**: Clicks divided by impressions
- **Conversion Rate**: Purchases divided by clicks
- **Return on Ad Spend (ROAS)**: Revenue divided by ad spend

## Pro Tips for Success

### YouTube Success Tips
1. **Test Different Video Lengths**: Find what works for your audience
2. **Use End Screens**: Promote other videos or your website
3. **Create Playlists**: Organize content for better user experience
4. **Engage with Comments**: Build community and trust

### Shopping Success Tips
1. **Competitive Pricing**: Monitor and adjust prices regularly
2. **Product Reviews**: Encourage and showcase customer reviews
3. **Seasonal Optimization**: Adjust for holidays and trends
4. **Local Inventory**: Use local inventory ads for physical stores
    `,
    survey: {
      questions: [
        {
          question: "How long should you hook viewers in YouTube ads?",
          options: ["First 10 seconds", "First 5 seconds", "First 15 seconds", "First 30 seconds"],
          correct: 1,
        },
        {
          question: "What's required before setting up Shopping campaigns?",
          options: ["YouTube channel", "Google Merchant Center", "Display campaigns", "Search campaigns"],
          correct: 1,
        },
        {
          question: "What's the minimum video resolution for YouTube ads?",
          options: ["480p", "720p", "1080p", "4K"],
          correct: 1,
        },
      ],
    },
  },
  {
    id: 4,
    title: "Advanced Optimization Strategies",
    content: `
# Advanced Optimization Strategies

## Advanced Bidding Strategies

### Smart Bidding Options
Google's machine learning-powered bidding strategies can help optimize your campaigns automatically.

**Smart Bidding Types:**
1. **Target CPA**: Optimize for a specific cost per acquisition
2. **Target ROAS**: Optimize for a specific return on ad spend
3. **Maximize Conversions**: Get the most conversions within budget
4. **Maximize Conversion Value**: Get the highest conversion value
5. **Enhanced CPC**: Adjust manual bids for better performance

**DO:**
- Have sufficient conversion data before switching to smart bidding
- Set realistic targets based on historical performance
- Allow 2-3 weeks for the algorithm to learn and optimize
- Monitor performance and adjust targets as needed

**DON'T:**
- Switch to smart bidding without enough conversion data
- Set unrealistic CPA or ROAS targets
- Make frequent changes to bidding strategies
- Ignore the learning period recommendations

### Advanced Audience Strategies

**Custom Audiences:**
1. **Customer Match**: Upload customer email lists
2. **Similar Audiences**: Find users similar to your customers
3. **Website Visitors**: Retarget based on site behavior
4. **App Users**: Target based on app interactions

**Audience Layering:**
- Combine demographic and interest targeting
- Use audience exclusions to refine targeting
- Create audience bid adjustments
- Test different audience combinations

## Advanced Campaign Structures

### Single Keyword Ad Groups (SKAGs)
**Benefits:**
- Higher Quality Scores
- Better ad relevance
- More precise bid control
- Improved performance tracking

**Implementation:**
- Create one ad group per keyword
- Write ads specific to that keyword
- Use exact match keywords
- Monitor and optimize individually

### Alpha/Beta Campaign Structure
**Alpha Campaign:**
- Exact match keywords
- Higher bids
- Proven performers

**Beta Campaign:**
- Broad match keywords
- Lower bids
- Testing new opportunities

## Advanced Tracking and Analytics

### Conversion Tracking Setup
**Enhanced Conversions:**
- Improve conversion measurement accuracy
- Use first-party data for better attribution
- Comply with privacy regulations
- Get more complete conversion data

**Attribution Models:**
- **Last Click**: Credit to final click
- **First Click**: Credit to first click
- **Linear**: Equal credit to all clicks
- **Time Decay**: More credit to recent clicks
- **Data-Driven**: Machine learning attribution

### Advanced Analytics Integration
**Google Analytics 4 Integration:**
- Import GA4 goals as conversions
- Use enhanced ecommerce data
- Create custom audiences
- Analyze user behavior paths

**Custom Reporting:**
- Set up automated reports
- Create custom dashboards
- Use Google Data Studio for visualization
- Track micro and macro conversions

## Advanced Optimization Techniques

### Ad Copy Optimization
**Dynamic Keyword Insertion:**
- Automatically insert searched keywords
- Improve ad relevance
- Increase click-through rates
- Use responsibly to maintain quality

**Ad Customizers:**
- Show real-time information (prices, inventory)
- Create urgency with countdown timers
- Personalize ads based on location
- Update ads automatically

### Landing Page Optimization
**A/B Testing Elements:**
- Headlines and subheadings
- Call-to-action buttons
- Images and videos
- Form fields and layout
- Color schemes and design

**Technical Optimization:**
- Page loading speed (aim for under 3 seconds)
- Mobile responsiveness
- SSL certificate implementation
- Clear navigation and user flow

## Competitive Analysis and Strategy

### Competitor Research
**Tools and Techniques:**
- Google Ads Auction Insights
- SEMrush or Ahrefs for keyword research
- Facebook Ad Library for creative inspiration
- Manual searches to see competitor ads

**Analysis Points:**
- Keyword strategies and bid levels
- Ad copy and messaging approaches
- Landing page designs and offers
- Seasonal campaign patterns

### Market Positioning
**Differentiation Strategies:**
- Unique value propositions
- Competitive pricing strategies
- Superior customer service
- Innovative product features

## Advanced Budget Management

### Budget Allocation Strategies
**Performance-Based Allocation:**
- Allocate more budget to high-performing campaigns
- Use shared budgets for related campaigns
- Implement dayparting for optimal timing
- Adjust for seasonal trends and events

**Portfolio Bidding:**
- Manage multiple campaigns with shared goals
- Balance performance across campaigns
- Optimize for overall portfolio performance
- Use cross-campaign insights

## Automation and Scripts

### Google Ads Scripts
**Common Automation Tasks:**
- Bid adjustments based on weather
- Pause ads when inventory is low
- Generate performance reports
- Monitor account health

**Implementation Best Practices:**
- Test scripts in preview mode first
- Set up proper error handling
- Schedule scripts to run at optimal times
- Monitor script performance regularly

## Pro Tips for Advanced Success

1. **Continuous Testing**: Always have tests running
2. **Data-Driven Decisions**: Base changes on statistical significance
3. **Holistic Approach**: Consider the entire customer journey
4. **Stay Updated**: Keep up with Google Ads feature releases
5. **Documentation**: Keep detailed records of changes and results
    `,
    survey: {
      questions: [
        {
          question: "How long should you wait for smart bidding to learn and optimize?",
          options: ["1 week", "2-3 weeks", "1 month", "3 months"],
          correct: 1,
        },
        {
          question: "What does SKAG stand for?",
          options: [
            "Smart Keyword Ad Groups",
            "Single Keyword Ad Groups",
            "Strategic Keyword Ad Groups",
            "Special Keyword Ad Groups",
          ],
          correct: 1,
        },
        {
          question: "What should your landing page loading speed be?",
          options: ["Under 5 seconds", "Under 3 seconds", "Under 10 seconds", "Speed doesn't matter"],
          correct: 1,
        },
      ],
    },
  },
  {
    id: 5,
    title: "Analytics & Performance Tracking",
    content: `
# Analytics & Performance Tracking

## Essential Google Ads Metrics

### Primary Performance Indicators

**Click Metrics:**
- **Clicks**: Total number of ad clicks
- **Click-Through Rate (CTR)**: Clicks ÷ Impressions
- **Average Cost Per Click (CPC)**: Total cost ÷ Total clicks

**Impression Metrics:**
- **Impressions**: How many times your ad was shown
- **Impression Share**: Your impressions ÷ Total available impressions
- **Search Impression Share**: Your share of search impressions

**Conversion Metrics:**
- **Conversions**: Completed desired actions
- **Conversion Rate**: Conversions ÷ Clicks
- **Cost Per Conversion (CPA)**: Total cost ÷ Total conversions
- **Return on Ad Spend (ROAS)**: Revenue ÷ Ad spend

### Quality and Relevance Metrics

**Quality Score Components:**
1. **Expected CTR**: Likelihood of your ad being clicked
2. **Ad Relevance**: How closely your ad matches search intent
3. **Landing Page Experience**: Quality and relevance of your landing page

**DO:**
- Monitor Quality Score regularly
- Improve ad relevance by matching keywords to ad copy
- Optimize landing pages for user experience
- Use relevant ad extensions

**DON'T:**
- Ignore Quality Score warnings
- Use irrelevant keywords in ad groups
- Send traffic to generic or slow-loading pages
- Neglect mobile user experience

## Advanced Analytics Setup

### Conversion Tracking Implementation

**Types of Conversions to Track:**
1. **Primary Conversions**: Sales, leads, sign-ups
2. **Micro Conversions**: Email subscriptions, downloads
3. **Offline Conversions**: Phone calls, store visits
4. **Cross-Device Conversions**: Multi-device customer journeys

**Enhanced Conversions Setup:**
- Improve conversion measurement accuracy
- Use first-party data for better attribution
- Comply with privacy regulations
- Get more complete conversion data

### Google Analytics 4 Integration

**Key Benefits:**
- More comprehensive user journey tracking
- Better cross-platform measurement
- Enhanced audience insights
- Improved conversion attribution

**Setup Steps:**
1. Link Google Ads and GA4 accounts
2. Import GA4 goals as Google Ads conversions
3. Set up enhanced ecommerce tracking
4. Configure audience sharing between platforms

## Performance Analysis Techniques

### Campaign Performance Analysis

**Regular Review Schedule:**
- **Daily**: Budget pacing, major performance changes
- **Weekly**: Keyword performance, ad copy testing results
- **Monthly**: Overall campaign performance, strategic adjustments
- **Quarterly**: Account structure review, competitive analysis

**Key Questions to Ask:**
1. Which campaigns are driving the most valuable conversions?
2. What time of day/week performs best?
3. Which devices and locations generate the highest ROAS?
4. Are there seasonal patterns in performance?

### Keyword Performance Analysis

**High-Performing Keywords:**
- Increase bids to capture more traffic
- Expand with similar keyword variations
- Create dedicated ad groups for top performers
- Use in ad copy and landing page content

**Underperforming Keywords:**
- Lower bids or pause if consistently poor
- Improve ad relevance and landing page experience
- Add as negative keywords to other campaigns
- Analyze search terms for optimization opportunities

## Reporting and Dashboards

### Custom Report Creation

**Essential Reports:**
1. **Campaign Performance Report**: Overall campaign metrics
2. **Keyword Performance Report**: Individual keyword analysis
3. **Search Terms Report**: Actual search queries triggering ads
4. **Demographic Performance Report**: Age, gender, income analysis
5. **Geographic Performance Report**: Location-based performance

**Report Customization:**
- Add relevant columns for your business goals
- Set up automated email delivery
- Use filters to focus on important data
- Create different reports for different stakeholders

### Dashboard Creation

**Google Data Studio Integration:**
- Connect Google Ads data automatically
- Create visual charts and graphs
- Combine with other data sources (GA4, social media)
- Share interactive dashboards with team members

**Key Dashboard Elements:**
- Performance overview (impressions, clicks, conversions)
- Trend analysis (performance over time)
- Goal tracking (CPA, ROAS targets)
- Budget utilization and pacing

## Attribution and Customer Journey Analysis

### Attribution Models

**Understanding Different Models:**
- **Last Click**: Simple but may undervalue upper-funnel touchpoints
- **First Click**: Good for awareness campaigns
- **Linear**: Equal credit to all touchpoints
- **Time Decay**: More credit to recent interactions
- **Data-Driven**: Uses machine learning for optimal attribution

**Choosing the Right Model:**
- Consider your sales cycle length
- Evaluate touchpoint importance
- Test different models with your data
- Align with business objectives

### Customer Journey Insights

**Multi-Touch Analysis:**
- Identify common conversion paths
- Understand the role of different campaigns
- Optimize budget allocation across touchpoints
- Improve cross-channel coordination

## Performance Optimization Based on Data

### Data-Driven Optimization Process

**Step 1: Data Collection**
- Ensure proper tracking implementation
- Allow sufficient data collection time
- Verify data accuracy and completeness

**Step 2: Analysis and Insights**
- Identify performance patterns and trends
- Compare against benchmarks and goals
- Find optimization opportunities

**Step 3: Hypothesis Formation**
- Develop testable optimization theories
- Prioritize based on potential impact
- Create clear success metrics

**Step 4: Implementation and Testing**
- Make changes systematically
- Monitor results closely
- Document all changes and outcomes

**Step 5: Results Analysis**
- Measure against success criteria
- Determine statistical significance
- Apply learnings to other campaigns

## Advanced Analytics Features

### Audience Insights

**Demographic Analysis:**
- Age and gender performance
- Household income correlations
- Parental status impact
- Geographic performance variations

**Interest and Behavior Analysis:**
- In-market audience performance
- Affinity audience insights
- Custom audience effectiveness
- Similar audience expansion opportunities

### Competitive Intelligence

**Auction Insights Report:**
- Impression share comparison
- Average position analysis
- Overlap rate with competitors
- Top of page rate comparison

**Market Analysis:**
- Seasonal trend identification
- Competitive landscape changes
- Opportunity identification
- Threat assessment

## Pro Tips for Analytics Success

1. **Set Up Proper Tracking First**: Ensure accurate data collection before optimization
2. **Focus on Business Metrics**: Prioritize metrics that align with business goals
3. **Use Statistical Significance**: Don't make decisions on small data samples
4. **Regular Audits**: Periodically review tracking setup and data accuracy
5. **Continuous Learning**: Stay updated on new analytics features and best practices

## Common Analytics Mistakes to Avoid

**DON'T:**
- Make decisions based on insufficient data
- Ignore mobile vs desktop performance differences
- Focus only on last-click attribution
- Neglect to set up proper conversion tracking
- Change too many variables at once
- Ignore seasonal performance patterns
    `,
    survey: {
      questions: [
        {
          question: "What are the three components of Quality Score?",
          options: [
            "CTR, CPC, Conversions",
            "Expected CTR, Ad Relevance, Landing Page Experience",
            "Impressions, Clicks, Cost",
            "Keywords, Ads, Bids",
          ],
          correct: 1,
        },
        {
          question: "How often should you review campaign performance in detail?",
          options: ["Daily", "Weekly", "Monthly", "All of the above for different aspects"],
          correct: 3,
        },
        {
          question: "What does ROAS stand for?",
          options: [
            "Return on Advertising Sales",
            "Return on Ad Spend",
            "Revenue on Ad Spend",
            "Return on Advertising Strategy",
          ],
          correct: 1,
        },
      ],
    },
  },
]

export default function GoogleAdsContentPage() {
  const [currentModule, setCurrentModule] = useState(1)
  const [completedModules, setCompletedModules] = useState<number[]>([])
  const [showSurvey, setShowSurvey] = useState(false)
  const [hasAccess, setHasAccess] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const checkAccess = () => {
      const cookies = document.cookie.split(";")
      const accessCookie = cookies.find(
        (cookie) => cookie.trim().startsWith("course-access=") && cookie.includes("google-ads-mastery"),
      )

      if (!accessCookie) {
        router.push("/courses/google-ads-mastery")
        return
      }

      setHasAccess(true)
    }

    checkAccess()
  }, [router])

  const handleModuleComplete = (moduleId: number) => {
    if (!completedModules.includes(moduleId)) {
      setCompletedModules([...completedModules, moduleId])
    }
    setShowSurvey(false)

    if (moduleId < modules.length) {
      setCurrentModule(moduleId + 1)
    }
  }

  const handleSurveyComplete = () => {
    handleModuleComplete(currentModule)
  }

  const progress = (completedModules.length / modules.length) * 100

  if (!hasAccess) {
    return <div>Checking access...</div>
  }

  return (
    <CourseContentWithAI>
      <div className="min-h-screen py-8 px-4 md:px-12 lg:px-24">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-4">Google Ads Complete Mastery</h1>
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm text-gray-600 dark:text-gray-300">
                Progress: {completedModules.length}/{modules.length} modules completed
              </span>
              <span className="text-sm font-medium">{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="w-full" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <BookOpen className="h-5 w-5 mr-2" />
                    Course Modules
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {modules.map((module) => (
                      <button
                        key={module.id}
                        onClick={() => setCurrentModule(module.id)}
                        className={`w-full text-left p-3 rounded-lg transition-colors ${
                          currentModule === module.id
                            ? "bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300"
                            : "hover:bg-gray-100 dark:hover:bg-gray-800"
                        }`}
                      >
                        <div className="flex items-center">
                          {completedModules.includes(module.id) ? (
                            <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                          ) : currentModule === module.id ? (
                            <Play className="h-4 w-4 text-blue-500 mr-2" />
                          ) : (
                            <Lock className="h-4 w-4 text-gray-400 mr-2" />
                          )}
                          <span className="text-sm font-medium">{module.title}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-3">
              <Card>
                <CardHeader>
                  <CardTitle>{modules[currentModule - 1]?.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  {showSurvey ? (
                    <ModuleSurvey
                      module={modules[currentModule - 1]}
                      onComplete={handleSurveyComplete}
                      onBack={() => setShowSurvey(false)}
                    />
                  ) : (
                    <div>
                      <div className="prose dark:prose-invert max-w-none mb-8">
                        <div
                          dangerouslySetInnerHTML={{
                            __html: modules[currentModule - 1]?.content.replace(/\n/g, "<br>") || "",
                          }}
                        />
                      </div>

                      <div className="flex justify-between">
                        <Button
                          variant="outline"
                          onClick={() => setCurrentModule(Math.max(1, currentModule - 1))}
                          disabled={currentModule === 1}
                        >
                          Previous Module
                        </Button>

                        <Button onClick={() => setShowSurvey(true)} className="bg-blue-500 hover:bg-blue-600">
                          Take Knowledge Check
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </CourseContentWithAI>
  )
}
