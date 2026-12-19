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
    title: "Pinterest Business Setup",
    content: `
# Pinterest Business Setup

## Getting Started with Pinterest for Business

### Why Pinterest for Business?
Pinterest is a visual discovery platform where users actively search for ideas and inspiration. Unlike other social platforms, Pinterest users are in a shopping mindset, making it perfect for businesses.

**Key Benefits:**
- High purchase intent from users
- Long-lasting content (Pins can drive traffic for months)
- Visual storytelling opportunities
- Strong female demographic (though growing male audience)
- Great for lifestyle, fashion, food, home, and DIY businesses

## Setting Up Your Pinterest Business Account

### Step 1: Create Your Business Account

**DO:**
- Use your business email address
- Choose a business name that matches your brand
- Select the correct business type and location
- Verify your website immediately
- Complete your business profile fully

**DON'T:**
- Use personal email for business account
- Choose a confusing or generic business name
- Skip the website verification process
- Leave profile sections incomplete
- Ignore Pinterest's business guidelines

### Step 2: Optimize Your Business Profile

**Profile Optimization Checklist:**
1. **Profile Photo**: Use your logo (minimum 165x165 pixels)
2. **Business Name**: Clear, searchable business name
3. **Bio**: Include keywords and what you offer (160 characters)
4. **Website**: Link to your main website
5. **Location**: Add if you have physical locations

**Bio Writing Tips:**
- Include relevant keywords naturally
- Mention what you sell or offer
- Add your location if relevant
- Use a friendly, approachable tone
- Include a call-to-action

### Step 3: Claim Your Website and Social Accounts

**Website Claiming Process:**
1. Add HTML tag to your website
2. Upload HTML file to your server
3. Add meta tag to your site's head section
4. Verify through your website provider

**Benefits of Website Claiming:**
- Get analytics for all Pins from your website
- Your profile photo appears on Pins from your site
- Access to Pinterest Analytics
- Ability to create Rich Pins

### Step 4: Set Up Rich Pins

**Types of Rich Pins:**
1. **Product Pins**: Show real-time pricing and availability
2. **Recipe Pins**: Include ingredients and cooking times
3. **Article Pins**: Show headline, author, and story description

**Rich Pins Setup:**
- Add appropriate meta tags to your website
- Use Pinterest's Rich Pins Validator
- Apply for Rich Pins approval
- Monitor for proper display

## Pinterest Business Tools Overview

### Pinterest Analytics
**Key Metrics to Monitor:**
- **Impressions**: How many times your Pins were seen
- **Engagements**: Saves, clicks, and other interactions
- **Pin Clicks**: Traffic driven to your website
- **Profile Visits**: People viewing your profile

### Pinterest Ads Manager
**Campaign Objectives:**
- **Brand Awareness**: Increase visibility
- **Traffic**: Drive website visits
- **Conversions**: Generate sales or leads
- **Video Views**: Promote video content

### Pinterest Shopping Features
**Shopping Ads Requirements:**
- Verified website
- Product catalog upload
- Compliance with Pinterest's merchant guidelines
- High-quality product images

## Content Strategy Foundation

### Understanding Pinterest SEO

**Pinterest SEO Basics:**
- Pinterest functions like a search engine
- Users search with specific keywords
- Optimize Pins for discovery
- Use relevant, searchable terms

**Keyword Research for Pinterest:**
1. Use Pinterest's search bar for suggestions
2. Check Pinterest Trends for seasonal insights
3. Analyze competitor Pin descriptions
4. Use Pinterest's guided search feature

### Board Strategy

**Board Creation Best Practices:**
**DO:**
- Create boards around specific topics/keywords
- Use keyword-rich board titles
- Write detailed board descriptions
- Organize boards logically
- Create seasonal boards

**DON'T:**
- Create too many boards initially
- Use vague or generic board names
- Leave board descriptions empty
- Mix unrelated content in boards
- Ignore board organization

**Board Types to Consider:**
1. **Product Categories**: Organize by product types
2. **Seasonal Content**: Holiday and seasonal themes
3. **Lifestyle Boards**: Show products in use
4. **Educational Content**: How-to and tips
5. **Behind-the-Scenes**: Company culture and process

## Pinterest Best Practices

### Content Guidelines

**Image Requirements:**
- **Aspect Ratio**: 2:3 (1000x1500 pixels ideal)
- **File Format**: PNG or JPEG
- **File Size**: Under 20MB
- **Quality**: High-resolution, clear images

**Pin Description Best Practices:**
- Use 100-200 characters for optimal performance
- Include relevant keywords naturally
- Add a clear call-to-action
- Use hashtags sparingly (2-5 relevant ones)
- Write for your audience, not just search

### Posting Strategy

**Frequency Guidelines:**
- **New Pins**: 5-25 new Pins per day
- **Repinning**: Mix of your content and others' content
- **Consistency**: Regular posting schedule
- **Quality over Quantity**: Focus on high-quality content

**Timing Optimization:**
- Post when your audience is most active
- Use Pinterest Analytics to find optimal times
- Consider time zones of your target audience
- Test different posting times

## Common Setup Mistakes to Avoid

**DON'T:**
- Convert personal account without backing up content
- Ignore Pinterest's community guidelines
- Use low-quality or blurry images
- Spam with too many Pins at once
- Neglect to engage with other users' content
- Forget to add website links to Pins
- Use irrelevant hashtags or keywords

## Pro Tips for Success

1. **Consistency is Key**: Regular pinning builds momentum
2. **Engage with Community**: Save and comment on others' Pins
3. **Seasonal Planning**: Plan content around holidays and seasons
4. **Mobile Optimization**: Most users browse on mobile
5. **Test and Learn**: Experiment with different content types
    `,
    survey: {
      questions: [
        {
          question: "What's the ideal aspect ratio for Pinterest Pins?",
          options: ["1:1 (Square)", "2:3 (Vertical)", "16:9 (Horizontal)", "4:5 (Portrait)"],
          correct: 1,
        },
        {
          question: "What should you do immediately after creating a Pinterest Business account?",
          options: ["Start pinning content", "Verify your website", "Create 50 boards", "Follow competitors"],
          correct: 1,
        },
        {
          question: "How many characters should your Pin descriptions be for optimal performance?",
          options: ["50-75 characters", "100-200 characters", "300-500 characters", "As long as possible"],
          correct: 1,
        },
      ],
    },
  },
  {
    id: 2,
    title: "Pin Creation & Strategy",
    content: `
# Pin Creation & Strategy

## Creating High-Performing Pins

### Visual Design Principles

**Essential Design Elements:**
1. **Clear, High-Quality Images**: Sharp, well-lit photos
2. **Readable Text Overlay**: Easy-to-read fonts and colors
3. **Brand Consistency**: Consistent colors, fonts, and style
4. **Compelling Headlines**: Attention-grabbing titles
5. **Call-to-Action**: Clear next steps for users

**Design Best Practices:**
**DO:**
- Use vertical images (2:3 aspect ratio)
- Include your brand colors and fonts
- Add text overlay for context
- Use high contrast for readability
- Keep design clean and uncluttered

**DON'T:**
- Use blurry or low-resolution images
- Overcrowd with too much text
- Use fonts that are hard to read
- Ignore your brand guidelines
- Copy other brands' exact designs

### Pin Types and Formats

**Standard Pins:**
- Single image with description
- Most common Pin type
- Great for products, articles, and ideas
- Can include multiple images in carousel format

**Video Pins:**
- Short videos (4 seconds to 15 minutes)
- Higher engagement rates
- Great for tutorials and behind-the-scenes
- Auto-play in feed

**Story Pins:**
- Multi-page format (up to 20 pages)
- Can include images, videos, and text
- Great for step-by-step tutorials
- Higher visibility in Pinterest feed

**Shopping Pins:**
- Include product information and pricing
- Direct link to purchase
- Require product catalog setup
- Show real-time availability

## Content Strategy Development

### Content Pillars

**Educational Content (40%):**
- How-to tutorials
- Tips and tricks
- Industry insights
- Problem-solving content

**Inspirational Content (30%):**
- Lifestyle imagery
- Before/after transformations
- User-generated content
- Aspirational visuals

**Product/Service Content (20%):**
- Product showcases
- Service demonstrations
- Customer testimonials
- Behind-the-scenes content

**Promotional Content (10%):**
- Sales and discounts
- New product launches
- Event announcements
- Limited-time offers

### Seasonal Content Planning

**Seasonal Strategy:**
- Plan content 45-60 days in advance
- Research Pinterest seasonal trends
- Create holiday-specific boards
- Adapt evergreen content for seasons

**Key Seasonal Periods:**
1. **Back-to-School** (July-August)
2. **Halloween** (September-October)
3. **Holiday Season** (November-December)
4. **New Year/Wellness** (January-February)
5. **Spring/Easter** (March-April)
6. **Summer/Vacation** (May-June)

## Pinterest SEO Optimization

### Keyword Research and Implementation

**Keyword Research Process:**
1. **Pinterest Search Bar**: Type keywords and note suggestions
2. **Pinterest Trends**: Check seasonal keyword popularity
3. **Competitor Analysis**: Study successful Pins in your niche
4. **Google Keyword Planner**: Cross-reference with Google data

**Keyword Placement Strategy:**
- **Pin Titles**: Include primary keyword naturally
- **Pin Descriptions**: Use 2-3 relevant keywords
- **Board Names**: Keyword-rich board titles
- **Board Descriptions**: Detailed keyword descriptions
- **Alt Text**: Describe images with keywords

### Writing Compelling Pin Descriptions

**Description Structure:**
1. **Hook**: Grab attention in first line
2. **Value Proposition**: What will users get?
3. **Keywords**: Naturally integrated throughout
4. **Call-to-Action**: Clear next step
5. **Hashtags**: 2-5 relevant hashtags

**Example Pin Description:**
"Transform your small living room with these 15 space-saving ideas! Discover clever storage solutions and decorating tips that make any room feel bigger and more organized. Perfect for apartments and tiny homes. #SmallSpaceLiving #HomeDecor #InteriorDesign"

### Hashtag Strategy

**Hashtag Best Practices:**
**DO:**
- Use 2-5 relevant hashtags per Pin
- Mix popular and niche hashtags
- Research hashtag popularity
- Create branded hashtags
- Place hashtags at end of description

**DON'T:**
- Use more than 10 hashtags
- Use irrelevant trending hashtags
- Repeat same hashtags on every Pin
- Use banned or flagged hashtags
- Put hashtags in the middle of descriptions

## Content Creation Workflow

### Planning and Scheduling

**Content Calendar Creation:**
1. **Monthly Themes**: Plan overarching topics
2. **Weekly Focus**: Specific content types
3. **Daily Pins**: Individual Pin planning
4. **Seasonal Integration**: Holiday and trend alignment

**Batch Content Creation:**
- Design multiple Pins in one session
- Write descriptions in batches
- Schedule Pins using Pinterest Business tools
- Prepare seasonal content in advance

### Tools and Resources

**Design Tools:**
- **Canva**: Templates and easy editing
- **Adobe Creative Suite**: Professional design
- **PicMonkey**: Photo editing and templates
- **Over**: Mobile design app

**Scheduling Tools:**
- **Pinterest Business**: Native scheduling
- **Tailwind**: Pinterest-specific scheduler
- **Later**: Multi-platform scheduling
- **Buffer**: Social media management

**Analytics Tools:**
- **Pinterest Analytics**: Native insights
- **Google Analytics**: Website traffic tracking
- **Tailwind Insights**: Advanced Pinterest analytics

## Pin Performance Optimization

### A/B Testing Strategies

**Elements to Test:**
1. **Pin Designs**: Different visual styles
2. **Headlines**: Various text overlays
3. **Descriptions**: Different keyword approaches
4. **Posting Times**: Optimal scheduling
5. **Board Placement**: Which boards perform best

**Testing Process:**
- Create 2-3 versions of same content
- Pin to same boards at different times
- Monitor performance for 30 days
- Analyze engagement and click-through rates
- Apply learnings to future content

### Performance Metrics

**Key Performance Indicators:**
- **Impressions**: Reach and visibility
- **Saves**: Content value and interest
- **Clicks**: Traffic generation
- **Comments**: Engagement quality
- **Close-ups**: Detail interest

**Optimization Actions:**
- **High Impressions, Low Saves**: Improve Pin design or relevance
- **High Saves, Low Clicks**: Strengthen call-to-action
- **Low Impressions**: Improve SEO and keywords
- **High Engagement**: Create similar content

## Content Repurposing Strategy

### Maximizing Content Value

**Repurposing Techniques:**
1. **Multiple Pin Designs**: Same content, different visuals
2. **Seasonal Updates**: Refresh content for holidays
3. **Format Variations**: Turn blog posts into infographics
4. **Board Redistribution**: Pin to multiple relevant boards

**Content Lifecycle:**
- **Fresh Pins**: New content creation
- **Repinning**: Share to additional boards
- **Refreshing**: Update old Pins with new designs
- **Archiving**: Remove outdated content

## Advanced Pin Strategies

### User-Generated Content

**UGC Collection Methods:**
- Encourage customers to share photos
- Create branded hashtags
- Run Pinterest contests
- Feature customer stories
- Collaborate with influencers

**UGC Best Practices:**
- Always ask permission before repinning
- Credit original creators
- Engage with user content
- Create UGC-specific boards
- Show appreciation for shares

### Collaborative Strategies

**Group Boards:**
- Join relevant group boards in your niche
- Follow group board rules strictly
- Contribute valuable content regularly
- Build relationships with other contributors

**Influencer Partnerships:**
- Collaborate with Pinterest influencers
- Create co-branded content
- Cross-promote on different boards
- Share audience insights

## Common Content Mistakes to Avoid

**DON'T:**
- Pin the same image to multiple boards simultaneously
- Use stock photos without customization
- Ignore Pinterest's image quality guidelines
- Create Pins without clear value proposition
- Neglect to update seasonal content
- Copy competitors' content exactly
- Forget to include website links

## Pro Tips for Pin Creation Success

1. **Mobile-First Design**: Most users browse on mobile
2. **Text Overlay**: Add context to images with text
3. **Brand Consistency**: Maintain visual brand identity
4. **Trend Awareness**: Stay current with Pinterest trends
5. **Quality Control**: Review all Pins before publishing
6. **Engagement**: Respond to comments and engage with community
    `,
    survey: {
      questions: [
        {
          question: "What percentage of your content should be educational according to the content pillar strategy?",
          options: ["20%", "30%", "40%", "50%"],
          correct: 2,
        },
        {
          question: "How many hashtags should you use per Pin for optimal performance?",
          options: ["1-2 hashtags", "2-5 hashtags", "5-10 hashtags", "10+ hashtags"],
          correct: 1,
        },
        {
          question: "How far in advance should you plan seasonal content?",
          options: ["1-2 weeks", "2-4 weeks", "45-60 days", "6 months"],
          correct: 2,
        },
      ],
    },
  },
  {
    id: 3,
    title: "Campaign Management",
    content: `
# Campaign Management

## Pinterest Ads Manager Overview

### Getting Started with Pinterest Ads

**Prerequisites for Pinterest Advertising:**
- Pinterest Business account
- Verified website
- Compliance with Pinterest advertising policies
- Clear business objectives and goals

**Campaign Objectives:**
1. **Brand Awareness**: Increase visibility and reach
2. **Traffic**: Drive visitors to your website
3. **Conversions**: Generate sales, leads, or sign-ups
4. **Video Views**: Promote video content
5. **App Installs**: Drive mobile app downloads

### Campaign Structure

**Pinterest Ads Hierarchy:**
1. **Campaign Level**: Overall objective and budget
2. **Ad Group Level**: Targeting and bidding
3. **Ad Level**: Creative assets and copy

**Campaign Organization Best Practices:**
**DO:**
- Create separate campaigns for different objectives
- Use clear, descriptive campaign names
- Set appropriate campaign budgets
- Organize ad groups by audience or product type

**DON'T:**
- Mix different objectives in one campaign
- Use vague or generic naming conventions
- Set unrealistic budget expectations
- Create overly complex campaign structures

## Setting Up Your First Campaign

### Campaign Creation Process

**Step 1: Choose Campaign Objective**
- **Brand Awareness**: Best for new businesses or product launches
- **Traffic**: Ideal for driving website visits and engagement
- **Conversions**: Perfect for sales-focused campaigns
- **Video Views**: Great for educational or entertainment content

**Step 2: Campaign Settings**
- **Campaign Name**: Descriptive and organized naming
- **Budget**: Daily or lifetime budget options
- **Schedule**: Start and end dates for campaigns
- **Bid Strategy**: Automatic or manual bidding

**Step 3: Ad Group Setup**
- **Targeting**: Demographics, interests, keywords
- **Placement**: Where ads will appear
- **Budget**: Ad group level budget allocation
- **Bidding**: Cost per click or impression goals

### Targeting Options

**Demographic Targeting:**
- **Age**: 18-24, 25-34, 35-44, 45-54, 55-64, 65+
- **Gender**: Male, female, or all
- **Location**: Country, state, city, or radius targeting
- **Language**: Primary language preferences
- **Device**: Mobile, desktop, or tablet

**Interest Targeting:**
- **Categories**: Broad interest categories
- **Subcategories**: More specific interests
- **Keywords**: Search-based targeting
- **Audiences**: Custom and lookalike audiences

**Behavioral Targeting:**
- **Engagement**: Users who engage with your Pins
- **Website Visitors**: Retargeting website traffic
- **Customer Lists**: Upload customer email lists
- **Lookalike Audiences**: Similar to your customers

## Advanced Targeting Strategies

### Custom Audiences

**Website Visitors:**
- Install Pinterest tag on your website
- Create audiences based on page visits
- Set audience duration (1-180 days)
- Exclude recent converters to avoid waste

**Customer Lists:**
- Upload email addresses or phone numbers
- Match with Pinterest users
- Create lookalike audiences
- Exclude existing customers from acquisition campaigns

**Engagement Audiences:**
- Target users who engaged with your Pins
- Include savers, clickers, and close-up viewers
- Create audiences based on specific Pin interactions
- Use for retargeting and lookalike creation

### Keyword Targeting

**Keyword Match Types:**
1. **Broad Match**: Reaches wider audience with related terms
2. **Phrase Match**: More specific targeting with exact phrases
3. **Exact Match**: Precise targeting for specific keywords

**Keyword Research for Ads:**
- Use Pinterest's keyword suggestions
- Analyze organic Pin performance
- Research competitor keywords
- Test seasonal and trending keywords

**Negative Keywords:**
- Exclude irrelevant search terms
- Prevent wasted ad spend
- Improve campaign relevance
- Regularly review and update

## Ad Creative Development

### Ad Formats

**Standard Pins:**
- Single image with description
- Most common ad format
- Great for product promotion
- Easy to create and test

**Video Pins:**
- Engaging video content
- Higher engagement rates
- Perfect for tutorials and demos
- Maximum 15 minutes length

**Carousel Ads:**
- Multiple images in one ad
- Showcase different products
- Tell a story across images
- Higher click-through rates

**Shopping Ads:**
- Product catalog integration
- Real-time pricing and availability
- Direct purchase path
- Require product feed setup

### Creative Best Practices

**Visual Guidelines:**
**DO:**
- Use high-quality, vertical images (2:3 ratio)
- Include lifestyle context
- Add text overlay for clarity
- Maintain brand consistency
- Test multiple creative variations

**DON'T:**
- Use blurry or low-resolution images
- Overcrowd with too much text
- Ignore Pinterest's creative guidelines
- Use misleading or clickbait imagery
- Forget to include clear call-to-actions

**Copy Guidelines:**
- Write compelling headlines (under 100 characters)
- Include relevant keywords naturally
- Add clear call-to-action
- Mention key benefits or features
- Keep descriptions concise and engaging

## Budget and Bidding Strategies

### Budget Planning

**Budget Types:**
1. **Daily Budget**: Amount spent per day
2. **Lifetime Budget**: Total campaign spend
3. **Campaign Budget**: Distributed across ad groups
4. **Ad Group Budget**: Specific to individual ad groups

**Budget Allocation Strategy:**
- Start with smaller budgets for testing
- Allocate more budget to high-performing ad groups
- Reserve budget for seasonal campaigns
- Monitor daily spend and adjust as needed

### Bidding Options

**Automatic Bidding:**
- Pinterest optimizes bids automatically
- Good for beginners
- Less control over individual bids
- Focuses on campaign objectives

**Manual Bidding:**
- Set maximum bid amounts
- More control over costs
- Requires active management
- Better for experienced advertisers

**Bid Strategies:**
- **Cost Per Click (CPC)**: Pay per click
- **Cost Per Mille (CPM)**: Pay per 1000 impressions
- **Cost Per Acquisition (CPA)**: Pay per conversion

## Campaign Optimization

### Performance Monitoring

**Key Metrics to Track:**
- **Impressions**: Ad visibility and reach
- **Clicks**: Traffic generation
- **Click-Through Rate (CTR)**: Ad relevance and appeal
- **Cost Per Click (CPC)**: Efficiency of spend
- **Conversions**: Goal completions
- **Return on Ad Spend (ROAS)**: Revenue efficiency

**Monitoring Schedule:**
- **Daily**: Budget pacing and major changes
- **Weekly**: Performance trends and optimizations
- **Monthly**: Strategic adjustments and planning

### Optimization Strategies

**Performance-Based Optimizations:**
**High Impressions, Low CTR:**
- Improve ad creative quality
- Refine targeting parameters
- Test new ad copy
- Adjust bidding strategy

**High CTR, Low Conversions:**
- Optimize landing page experience
- Improve website loading speed
- Align ad message with landing page
- Review conversion tracking setup

**High Cost Per Conversion:**
- Refine audience targeting
- Improve ad relevance
- Test lower-funnel keywords
- Optimize bidding strategy

### A/B Testing Framework

**Elements to Test:**
1. **Creative Assets**: Images, videos, copy
2. **Targeting**: Audiences, keywords, demographics
3. **Bidding**: Manual vs automatic, bid amounts
4. **Ad Formats**: Standard vs video vs carousel
5. **Landing Pages**: Different page experiences

**Testing Process:**
- Test one element at a time
- Run tests for statistical significance
- Allow sufficient time for data collection
- Document results and learnings
- Apply insights to future campaigns

## Campaign Scaling Strategies

### Horizontal Scaling

**Expansion Methods:**
- Add new ad groups with different targeting
- Create campaigns for new product lines
- Expand to new geographic markets
- Test additional ad formats

**Audience Expansion:**
- Create lookalike audiences from converters
- Test broader interest categories
- Expand keyword targeting
- Add new demographic segments

### Vertical Scaling

**Budget Increases:**
- Gradually increase budgets on winning campaigns
- Monitor performance during scaling
- Maintain target cost per acquisition
- Scale successful ad groups first

**Bid Optimization:**
- Increase bids on high-performing keywords
- Adjust bids based on device performance
- Optimize for different times of day
- Use bid modifiers for better control

## Seasonal Campaign Management

### Holiday Campaign Planning

**Seasonal Strategy:**
- Plan campaigns 6-8 weeks in advance
- Research Pinterest seasonal trends
- Create holiday-specific creative assets
- Adjust budgets for peak seasons

**Key Shopping Seasons:**
1. **Back-to-School** (July-August)
2. **Halloween** (September-October)
3. **Black Friday/Cyber Monday** (November)
4. **Holiday Season** (December)
5. **New Year** (January)
6. **Valentine's Day** (February)
7. **Spring/Easter** (March-April)
8. **Mother's Day** (May)
9. **Summer** (June-August)

### Campaign Calendar Management

**Planning Timeline:**
- **8 weeks before**: Campaign strategy and creative development
- **6 weeks before**: Campaign setup and testing
- **4 weeks before**: Campaign launch and optimization
- **2 weeks before**: Budget increases and scaling
- **During season**: Active monitoring and adjustments
- **After season**: Performance analysis and learnings

## Troubleshooting Common Issues

### Low Performance Diagnosis

**Low Impressions:**
- Check targeting isn't too narrow
- Increase bid amounts
- Expand keyword targeting
- Review ad approval status

**Low Click-Through Rate:**
- Improve ad creative quality
- Test new ad copy
- Refine audience targeting
- Check ad relevance

**High Cost Per Click:**
- Improve Quality Score
- Refine targeting
- Test manual bidding
- Add negative keywords

### Account Issues

**Ad Disapprovals:**
- Review Pinterest advertising policies
- Check for policy violations
- Edit and resubmit ads
- Contact Pinterest support if needed

**Tracking Issues:**
- Verify Pinterest tag installation
- Check conversion event setup
- Test tracking with Pinterest Tag Helper
- Review attribution settings

## Pro Tips for Campaign Success

1. **Start Small**: Begin with modest budgets and scale winners
2. **Quality Focus**: Prioritize high-quality creative assets
3. **Mobile Optimization**: Ensure mobile-friendly experience
4. **Seasonal Awareness**: Plan for seasonal trends and events
5. **Continuous Testing**: Always have tests running
6. **Data-Driven Decisions**: Base optimizations on performance data
7. **Patience**: Allow time for Pinterest's algorithm to optimize
    `,
    survey: {
      questions: [
        {
          question: "What are the three levels of Pinterest Ads campaign structure?",
          options: [
            "Campaign, Ad Group, Keywords",
            "Campaign, Ad Group, Ad",
            "Account, Campaign, Ad",
            "Campaign, Targeting, Creative",
          ],
          correct: 1,
        },
        {
          question: "How far in advance should you plan holiday campaigns?",
          options: ["2-3 weeks", "4-5 weeks", "6-8 weeks", "3-4 months"],
          correct: 2,
        },
        {
          question: "What should you do if your campaign has high impressions but low CTR?",
          options: ["Increase budget", "Improve ad creative quality", "Add more keywords", "Change campaign objective"],
          correct: 1,
        },
      ],
    },
  },
  {
    id: 4,
    title: "Optimization & Analytics",
    content: `
# Optimization & Analytics

## Pinterest Analytics Deep Dive

### Understanding Pinterest Analytics

**Analytics Access:**
- Available for Pinterest Business accounts
- 30-day data retention for most metrics
- Real-time and historical data
- Exportable reports for deeper analysis

**Key Analytics Sections:**
1. **Overview**: High-level account performance
2. **Profile**: Profile visits and follower growth
3. **Audience**: Demographic and interest insights
4. **Website**: Traffic and conversion data
5. **Video**: Video-specific performance metrics

### Essential Metrics and KPIs

**Reach and Awareness Metrics:**
- **Impressions**: Total times your Pins were seen
- **Reach**: Unique users who saw your Pins
- **Profile Visits**: People who visited your profile
- **Follower Growth**: New followers over time

**Engagement Metrics:**
- **Pin Clicks**: Clicks to your website
- **Saves**: Users who saved your Pins
- **Comments**: Engagement through comments
- **Close-ups**: Users who viewed Pin details

**Conversion Metrics:**
- **Outbound Clicks**: Clicks leaving Pinterest
- **Link Clicks**: Specific link interactions
- **Conversions**: Completed desired actions
- **Revenue**: Sales attributed to Pinterest

### Advanced Analytics Features

**Audience Insights:**
- **Demographics**: Age, gender, location breakdown
- **Interests**: Top interest categories of your audience
- **Devices**: Mobile vs desktop usage
- **Activity**: When your audience is most active

**Content Performance:**
- **Top Pins**: Best-performing content
- **Pin Formats**: Performance by Pin type
- **Board Performance**: Which boards drive most engagement
- **Seasonal Trends**: Performance patterns over time

## Performance Optimization Strategies

### Data-Driven Optimization Process

**Step 1: Data Collection**
- Gather sufficient data (minimum 30 days)
- Ensure proper tracking implementation
- Document baseline performance
- Identify key performance indicators

**Step 2: Performance Analysis**
- Compare against benchmarks
- Identify top and bottom performers
- Look for patterns and trends
- Segment data by different dimensions

**Step 3: Hypothesis Development**
- Form testable optimization theories
- Prioritize based on potential impact
- Consider resource requirements
- Set clear success metrics

**Step 4: Implementation and Testing**
- Make systematic changes
- Test one variable at a time
- Allow sufficient time for results
- Monitor performance closely

**Step 5: Results Analysis**
- Measure against success criteria
- Determine statistical significance
- Document learnings and insights
- Apply successful strategies broadly

### Content Optimization

**Pin Performance Analysis:**
**High-Performing Pins:**
- Analyze visual elements that work
- Identify successful keywords and descriptions
- Note optimal posting times
- Replicate successful formats

**Low-Performing Pins:**
- Identify common failure patterns
- Test improved versions
- Consider removing or updating
- Learn from unsuccessful elements

**Content Optimization Tactics:**
1. **Visual Improvements**: Better images, text overlays, branding
2. **SEO Optimization**: Keyword research and implementation
3. **Description Enhancement**: Compelling copy and CTAs
4. **Timing Optimization**: Post when audience is most active
5. **Format Testing**: Try different Pin types and formats

### Audience Optimization

**Audience Analysis:**
- Study demographic performance
- Identify high-value audience segments
- Understand interest patterns
- Analyze geographic performance

**Targeting Refinements:**
- Focus budget on high-performing segments
- Exclude low-performing demographics
- Create custom audiences from top performers
- Develop lookalike audiences

**Content Alignment:**
- Create content that resonates with top audiences
- Adjust messaging for different segments
- Optimize for preferred content formats
- Consider cultural and regional preferences

## Advanced Analytics Techniques

### Attribution Analysis

**Understanding Attribution:**
- **First-Click Attribution**: Credit to first Pinterest interaction
- **Last-Click Attribution**: Credit to final Pinterest interaction
- **Multi-Touch Attribution**: Credit distributed across touchpoints
- **View-Through Attribution**: Credit for impressions without clicks

**Attribution Window Settings:**
- **1-day**: Short consideration cycles
- **7-day**: Medium consideration cycles
- **30-day**: Long consideration cycles
- **Custom**: Tailored to your business needs

### Cohort Analysis

**Cohort Segmentation:**
- Group users by acquisition date
- Track behavior over time
- Identify retention patterns
- Understand lifetime value

**Analysis Applications:**
- Measure content performance longevity
- Understand seasonal user behavior
- Optimize for long-term engagement
- Improve user retention strategies

### Competitive Analysis

**Competitor Benchmarking:**
- Monitor competitor Pin performance
- Analyze their content strategies
- Track their posting frequency
- Study their audience engagement

**Tools for Competitive Analysis:**
- Pinterest search and exploration
- Third-party analytics tools
- Manual competitor monitoring
- Industry benchmark reports

## Conversion Tracking and Optimization

### Pinterest Tag Implementation

**Tag Setup Process:**
1. **Generate Pinterest Tag**: Create in Ads Manager
2. **Install Base Code**: Add to all website pages
3. **Set Up Events**: Track specific actions
4. **Verify Installation**: Use Pinterest Tag Helper
5. **Test Tracking**: Confirm events are firing

**Event Tracking:**
- **Page Visit**: General website visits
- **View Category**: Product category views
- **Search**: Site search actions
- **Add to Cart**: Shopping cart additions
- **Checkout**: Purchase process initiation
- **Purchase**: Completed transactions
- **Lead**: Form submissions or sign-ups
- **Custom**: Business-specific events

### Conversion Optimization

**Landing Page Optimization:**
**DO:**
- Ensure fast loading times (under 3 seconds)
- Create mobile-responsive designs
- Match landing page to Pin content
- Include clear call-to-action buttons
- Optimize for Pinterest traffic specifically

**DON'T:**
- Use generic landing pages
- Ignore mobile user experience
- Create confusing navigation
- Forget to test different page versions
- Neglect page loading speed

**Conversion Rate Optimization:**
1. **A/B Test Landing Pages**: Different designs and copy
2. **Optimize Forms**: Reduce friction and fields
3. **Improve Trust Signals**: Reviews, testimonials, security badges
4. **Enhance User Experience**: Clear navigation and information
5. **Mobile Optimization**: Ensure seamless mobile experience

## ROI and ROAS Analysis

### Calculating Return on Investment

**ROI Formula:**
ROI = (Revenue - Cost) / Cost × 100

**ROAS Formula:**
ROAS = Revenue / Ad Spend

**Key Considerations:**
- Include all costs (ad spend, promoted Pin costs)
- Track both direct and indirect revenue
- Consider lifetime customer value
- Account for attribution windows

### Profitability Analysis

**Cost Analysis:**
- **Direct Costs**: Ad spend, promoted Pin costs
- **Indirect Costs**: Time, tools, creative development
- **Opportunity Costs**: Alternative marketing channels
- **Total Cost of Ownership**: Complete investment picture

**Revenue Attribution:**
- **Direct Revenue**: Immediate sales from Pinterest
- **Assisted Revenue**: Multi-touch conversion paths
- **Lifetime Value**: Long-term customer worth
- **Brand Value**: Awareness and consideration impact

## Reporting and Communication

### Creating Effective Reports

**Report Structure:**
1. **Executive Summary**: Key highlights and insights
2. **Performance Overview**: Main metrics and trends
3. **Campaign Analysis**: Individual campaign performance
4. **Audience Insights**: Demographic and behavioral data
5. **Optimization Recommendations**: Next steps and improvements
6. **Appendix**: Detailed data and methodology

**Visualization Best Practices:**
- Use clear, easy-to-understand charts
- Include trend lines and comparisons
- Highlight key insights and anomalies
- Provide context for data points

### Stakeholder Communication

**Different Audience Needs:**
- **Executives**: High-level ROI and business impact
- **Marketing Team**: Tactical insights and optimizations
- **Creative Team**: Content performance and preferences
- **Sales Team**: Lead quality and conversion data

**Communication Frequency:**
- **Daily**: Performance monitoring (internal)
- **Weekly**: Optimization updates
- **Monthly**: Comprehensive performance review
- **Quarterly**: Strategic planning and goal setting

## Advanced Optimization Techniques

### Machine Learning and Automation

**Pinterest's Algorithm Optimization:**
- Understand how Pinterest's algorithm works
- Optimize for algorithm preferences
- Use consistent posting schedules
- Focus on engagement quality

**Automated Optimization:**
- Use Pinterest's automated bidding
- Implement dynamic product ads
- Set up automated rules for budget management
- Leverage smart targeting features

### Seasonal Optimization

**Seasonal Performance Analysis:**
- Identify seasonal trends in your data
- Plan content calendar around peak seasons
- Adjust budgets for seasonal fluctuations
- Create season-specific optimization strategies

**Holiday Optimization:**
- Analyze previous holiday performance
- Create holiday-specific content
- Adjust targeting for seasonal audiences
- Optimize for gift-giving and seasonal needs

## Troubleshooting and Problem-Solving

### Common Analytics Issues

**Data Discrepancies:**
- Check attribution window settings
- Verify tracking implementation
- Compare with other analytics platforms
- Account for different measurement methodologies

**Low Performance Diagnosis:**
- **Low Impressions**: Targeting too narrow, low bids
- **Low Engagement**: Poor content quality, wrong audience
- **Low Conversions**: Landing page issues, tracking problems
- **High Costs**: Poor targeting, low-quality content

### Performance Recovery Strategies

**Declining Performance:**
1. **Audit Recent Changes**: Identify what changed
2. **Competitive Analysis**: Check market conditions
3. **Content Refresh**: Update creative assets
4. **Targeting Review**: Refine audience parameters
5. **Technical Check**: Verify tracking and implementation

## Pro Tips for Analytics Success

1. **Regular Monitoring**: Check performance consistently
2. **Benchmark Comparison**: Compare against industry standards
3. **Holistic View**: Consider full customer journey
4. **Test Continuously**: Always have optimization tests running
5. **Document Everything**: Keep detailed records of changes
6. **Stay Updated**: Keep up with Pinterest feature updates
7. **Focus on Quality**: Prioritize engagement quality over quantity
8. **Mobile-First**: Optimize for mobile user experience
9. **Seasonal Planning**: Plan for seasonal trends and events
10. **Data-Driven Decisions**: Base all optimizations on solid data
    `,
    survey: {
      questions: [
        {
          question: "What is the minimum amount of data you should collect before making optimization decisions?",
          options: ["7 days", "14 days", "30 days", "90 days"],
          correct: 2,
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
        {
          question: "What should your landing page loading time be for optimal performance?",
          options: ["Under 5 seconds", "Under 3 seconds", "Under 10 seconds", "Speed doesn't matter"],
          correct: 1,
        },
      ],
    },
  },
]

export default function PinterestAdsContentPage() {
  const [currentModule, setCurrentModule] = useState(1)
  const [completedModules, setCompletedModules] = useState<number[]>([])
  const [showSurvey, setShowSurvey] = useState(false)
  const [hasAccess, setHasAccess] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const checkAccess = () => {
      const cookies = document.cookie.split(";")
      const accessCookie = cookies.find(
        (cookie) => cookie.trim().startsWith("course-access=") && cookie.includes("pinterest-ads-pro"),
      )

      if (!accessCookie) {
        router.push("/courses/pinterest-ads-pro")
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
            <h1 className="text-3xl font-bold mb-4">Pinterest Ads Professional</h1>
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
                      module={{id:currentModule,title:modules[currentModule-1].title,survey:modules[currentModule-1].survey.questions}}
                      onComplete={passed=>passed?handleSurveyComplete():setShowSurvey(false)}
                      onBack={()=>setShowSurvey(false)}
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
