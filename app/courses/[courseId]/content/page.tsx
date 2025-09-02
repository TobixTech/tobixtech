"use client"

import type React from "react"

import { useState } from "react"
import { notFound } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { CourseAIAssistant } from "@/components/course-ai-assistant"
import { ArrowLeft, Play, CheckCircle, Lock, BookOpen, Clock, Users, Target, Globe } from "lucide-react"

const courseContent = {
  "google-ads-mastery": {
    title: "Google Ads Mastery",
    icon: Target,
    modules: [
      {
        id: 1,
        title: "Google Ads Fundamentals",
        duration: "2 hours",
        completed: false,
        locked: false,
        content: `# Google Ads Fundamentals

Welcome to Google Ads Mastery! In this comprehensive module, you'll learn the foundation of Google's advertising platform.

## What is Google Ads?

Google Ads is Google's online advertising platform where advertisers pay to display brief advertisements, service offerings, product listings, or videos to web users. It can place ads both in the results of search engines like Google Search and on non-search websites, mobile apps, and videos.

## Key Concepts

### 1. Campaign Structure
- **Account Level**: Your Google Ads account
- **Campaign Level**: Where you set budget, location, and campaign type
- **Ad Group Level**: Where you group related keywords and ads
- **Keyword/Ad Level**: Individual keywords and advertisements

### 2. Campaign Types
- **Search Campaigns**: Text ads on Google search results
- **Display Campaigns**: Visual ads across Google's network
- **Shopping Campaigns**: Product listings with images and prices
- **Video Campaigns**: Video ads on YouTube and partner sites
- **App Campaigns**: Promote mobile app installs and engagement

### 3. Bidding and Budget
- **Cost-Per-Click (CPC)**: You pay when someone clicks your ad
- **Cost-Per-Mille (CPM)**: You pay per 1,000 impressions
- **Cost-Per-Acquisition (CPA)**: You pay when someone completes a desired action

## Getting Started Checklist

✅ Create your Google Ads account
✅ Link Google Analytics for better tracking
✅ Set up conversion tracking
✅ Define your advertising goals
✅ Research your target audience

## Best Practices

1. **Start with clear objectives**: Know what you want to achieve
2. **Research keywords thoroughly**: Use Google Keyword Planner
3. **Write compelling ad copy**: Focus on benefits, not features
4. **Optimize landing pages**: Ensure relevance and fast loading
5. **Monitor and adjust regularly**: Google Ads requires ongoing optimization

## Common Mistakes to Avoid

- Setting and forgetting campaigns
- Using broad match keywords without negatives
- Ignoring Quality Score
- Not testing ad variations
- Overlooking mobile optimization

Ready to dive deeper? Let's move on to Search Campaign Mastery!`,
      },
      {
        id: 2,
        title: "Search Campaign Mastery",
        duration: "3 hours",
        completed: false,
        locked: false,
        content: `# Search Campaign Mastery

Search campaigns are the foundation of Google Ads success. Learn how to create, optimize, and scale profitable search campaigns.

## Understanding Search Campaigns

Search campaigns show your ads when people search for keywords related to your business on Google. These are intent-driven ads that capture users actively looking for your products or services.

## Keyword Research Deep Dive

### Keyword Match Types

1. **Exact Match [keyword]**
   - Shows for searches that match the exact meaning
   - Highest relevance, lowest volume
   - Best for: High-converting, specific terms

2. **Phrase Match "keyword"**
   - Shows for searches that include the meaning of your keyword
   - Moderate relevance and volume
   - Best for: Balanced reach and control

3. **Broad Match keyword**
   - Shows for searches related to your keyword
   - Lowest relevance, highest volume
   - Best for: Discovery and reaching new audiences

### Keyword Research Tools

- **Google Keyword Planner**: Free tool for search volume and competition
- **Google Trends**: Understand seasonal trends and regional interest
- **Search Terms Report**: See actual queries triggering your ads
- **Competitor Analysis**: Research what keywords competitors are bidding on

## Ad Copy Excellence

### Headline Best Practices
- Include your main keyword in Headline 1
- Use numbers and specific benefits
- Create urgency or scarcity when appropriate
- Test emotional vs. rational appeals

### Description Optimization
- Highlight unique selling propositions
- Include a clear call-to-action
- Use ad extensions to provide more information
- Match the tone to your target audience

## Quality Score Optimization

Quality Score is Google's rating of the quality and relevance of your keywords and ads. It affects your ad rank and cost-per-click.

### Components of Quality Score:
1. **Expected Click-Through Rate (CTR)**
2. **Ad Relevance**
3. **Landing Page Experience**

### Improving Quality Score:
- Group keywords tightly by theme
- Write relevant ad copy for each ad group
- Optimize landing pages for relevance and speed
- Use negative keywords to improve relevance

## Advanced Search Strategies

### Audience Layering
- Add audience targeting to keyword campaigns
- Use "Observation" mode to gather data
- Adjust bids based on audience performance

### Bid Strategies
- **Manual CPC**: Full control over individual keyword bids
- **Enhanced CPC**: Automatic bid adjustments for conversions
- **Target CPA**: Automated bidding for specific cost-per-acquisition
- **Target ROAS**: Automated bidding for return on ad spend

## Campaign Structure Best Practices

### Single Keyword Ad Groups (SKAGs)
- One keyword per ad group for maximum relevance
- Easier to optimize and track performance
- Better Quality Scores and lower CPCs

### Alpha/Beta Campaign Structure
- Alpha campaigns: Exact match keywords, higher bids
- Beta campaigns: Phrase/broad match keywords, lower bids
- Use negative keywords to prevent overlap

Ready to master display advertising? Let's continue to the next module!`,
      },
      {
        id: 3,
        title: "Display Advertising Strategy",
        duration: "2.5 hours",
        completed: false,
        locked: true,
        content: "This module is locked. Complete the previous modules to unlock.",
      },
    ],
  },
  "meta-facebook-ads": {
    title: "Facebook Ads Pro",
    icon: Users,
    modules: [
      {
        id: 1,
        title: "Facebook Ads Manager Setup",
        duration: "1.5 hours",
        completed: false,
        locked: false,
        content: `# Facebook Ads Manager Setup

Welcome to Facebook Ads Pro! Let's start by setting up your Facebook Ads Manager for success.

## Getting Started with Facebook Business Manager

Facebook Business Manager is your central hub for managing your Facebook marketing efforts. It allows you to manage multiple ad accounts, pages, and team members in one place.

### Setting Up Business Manager

1. **Go to business.facebook.com**
2. **Click "Create Account"**
3. **Enter your business name and email**
4. **Verify your business**

### Adding Your Facebook Page

Your Facebook Page represents your business on Facebook. To add it to Business Manager:

1. Go to Business Settings
2. Click "Pages" in the left menu
3. Click "Add" and select "Add a Page"
4. Choose to add an existing page or create a new one

### Creating Your Ad Account

Your ad account is where you'll create and manage your Facebook ads:

1. In Business Settings, click "Ad Accounts"
2. Click "Add" and select "Create a New Ad Account"
3. Choose your country, currency, and time zone
4. Add payment method

## Facebook Pixel Setup

The Facebook Pixel is crucial for tracking conversions and building custom audiences.

### What is Facebook Pixel?

The Facebook Pixel is a piece of code that you place on your website. It collects data that helps you track conversions, optimize ads, and build targeted audiences.

### Installing Facebook Pixel

1. **Go to Events Manager**
2. **Click "Connect Data Sources"**
3. **Select "Web" and click "Get Started"**
4. **Choose "Facebook Pixel"**
5. **Enter your website URL**
6. **Install the pixel code**

### Pixel Installation Methods

- **Partner Integration**: Use platforms like Shopify, WordPress
- **Manual Installation**: Add code directly to your website
- **Google Tag Manager**: Manage all tracking codes in one place

## Campaign Objectives Overview

Facebook offers various campaign objectives based on your business goals:

### Awareness Objectives
- **Brand Awareness**: Reach people likely to be interested in your brand
- **Reach**: Show your ad to as many people as possible

### Consideration Objectives
- **Traffic**: Drive people to your website or app
- **Engagement**: Get more likes, comments, shares
- **App Installs**: Drive downloads of your mobile app
- **Video Views**: Promote videos to increase views
- **Lead Generation**: Collect leads directly on Facebook
- **Messages**: Start conversations with potential customers

### Conversion Objectives
- **Conversions**: Drive valuable actions on your website
- **Catalog Sales**: Show products from your catalog
- **Store Traffic**: Drive visits to physical stores

## Account Structure Best Practices

### Campaign Level
- Choose your objective
- Set campaign budget and schedule
- Define audience at campaign level (optional)

### Ad Set Level
- Define your target audience
- Choose placements
- Set budget and schedule
- Select optimization and delivery

### Ad Level
- Create your ad creative
- Write compelling copy
- Choose call-to-action button

## Facebook Ads Policies

Understanding Facebook's advertising policies is crucial to avoid disapprovals:

### Prohibited Content
- Illegal products or services
- Discriminatory practices
- Tobacco and related products
- Unsafe supplements
- Adult content

### Restricted Content
- Alcohol (with restrictions)
- Dating services
- Online gambling
- Prescription drugs
- Financial services

### Best Practices for Approval
- Use clear, honest ad copy
- Ensure landing pages match ad content
- Avoid excessive text in images
- Follow community standards

Ready to dive into audience targeting? Let's move to the next module!`,
      },
    ],
  },
  "web-development-fundamentals": {
    title: "Web Development Fundamentals",
    icon: Globe,
    modules: [
      {
        id: 1,
        title: "HTML5 Fundamentals",
        duration: "3 hours",
        completed: false,
        locked: false,
        content: `# HTML5 Fundamentals

Welcome to Web Development! HTML (HyperText Markup Language) is the foundation of every website. Let's master the basics and modern HTML5 features.

## What is HTML?

HTML is the standard markup language for creating web pages. It describes the structure of a web page using elements and tags.

## Basic HTML Structure

Every HTML document follows this basic structure:

\`\`\`html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>My First Web Page</title>
</head>
<body>
    <h1>Welcome to My Website</h1>
    <p>This is my first paragraph.</p>
</body>
</html>
\`\`\`

## Essential HTML Elements

### Headings
HTML provides six levels of headings:

\`\`\`html
<h1>Main Heading</h1>
<h2>Section Heading</h2>
<h3>Subsection Heading</h3>
<h4>Minor Heading</h4>
<h5>Small Heading</h5>
<h6>Smallest Heading</h6>
\`\`\`

### Paragraphs and Text Formatting

\`\`\`html
<p>This is a paragraph with <strong>bold text</strong> and <em>italic text</em>.</p>
<p>You can also use <mark>highlighted text</mark> and <small>small text</small>.</p>
\`\`\`

### Lists

**Unordered Lists:**
\`\`\`html
<ul>
    <li>First item</li>
    <li>Second item</li>
    <li>Third item</li>
</ul>
\`\`\`

**Ordered Lists:**
\`\`\`html
<ol>
    <li>Step one</li>
    <li>Step two</li>
    <li>Step three</li>
</ol>
\`\`\`

### Links and Images

\`\`\`html
<a href="https://example.com">Visit Example.com</a>
<img src="image.jpg" alt="Description of image">
\`\`\`

## HTML5 Semantic Elements

HTML5 introduced semantic elements that provide meaning to the structure:

\`\`\`html
<header>
    <nav>
        <ul>
            <li><a href="#home">Home</a></li>
            <li><a href="#about">About</a></li>
            <li><a href="#contact">Contact</a></li>
        </ul>
    </nav>
</header>

<main>
    <article>
        <h1>Article Title</h1>
        <p>Article content goes here...</p>
    </article>
    
    <aside>
        <h2>Related Links</h2>
        <ul>
            <li><a href="#">Link 1</a></li>
            <li><a href="#">Link 2</a></li>
        </ul>
    </aside>
</main>

<footer>
    <p>&copy; 2024 My Website. All rights reserved.</p>
</footer>
\`\`\`

## Forms and Input Elements

Forms are essential for user interaction:

\`\`\`html
<form action="/submit" method="POST">
    <label for="name">Name:</label>
    <input type="text" id="name" name="name" required>
    
    <label for="email">Email:</label>
    <input type="email" id="email" name="email" required>
    
    <label for="message">Message:</label>
    <textarea id="message" name="message" rows="4" cols="50"></textarea>
    
    <button type="submit">Send Message</button>
</form>
\`\`\`

## HTML5 Input Types

HTML5 introduced many new input types:

\`\`\`html
<input type="email" placeholder="Enter your email">
<input type="tel" placeholder="Phone number">
<input type="url" placeholder="Website URL">
<input type="date">
<input type="time">
<input type="number" min="1" max="100">
<input type="range" min="0" max="100" value="50">
<input type="color">
\`\`\`

## Best Practices

1. **Use semantic HTML**: Choose elements based on meaning, not appearance
2. **Always include alt text**: Make your content accessible
3. **Validate your HTML**: Use the W3C Markup Validator
4. **Keep it clean**: Use proper indentation and comments
5. **Mobile-first**: Always include the viewport meta tag

## Accessibility Considerations

- Use proper heading hierarchy (h1 → h2 → h3)
- Provide alt text for images
- Use labels for form inputs
- Ensure sufficient color contrast
- Make content keyboard navigable

## Practice Exercise

Create a simple personal portfolio page with:
- Header with navigation
- Main section with about information
- Section showcasing projects
- Contact form
- Footer with social links

Ready to style your HTML with CSS? Let's move to the next module!`,
      },
    ],
  },
}

export default function CourseContentPage({ params }: { params: { courseId: string } }) {
  const [currentModule, setCurrentModule] = useState(1)
  const [pinInput, setPinInput] = useState("")
  const [isUnlocked, setIsUnlocked] = useState(false)
  const [showPinDialog, setShowPinDialog] = useState(true)

  const course = courseContent[params.courseId as keyof typeof courseContent]

  if (!course) {
    notFound()
  }

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const response = await fetch("/api/validate-pin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          courseId: params.courseId,
          pin: pinInput,
        }),
      })

      const data = await response.json()

      if (data.valid) {
        setIsUnlocked(true)
        setShowPinDialog(false)
      } else {
        alert("Invalid PIN. Please try again.")
        setPinInput("")
      }
    } catch (error) {
      console.error("Error validating PIN:", error)
      alert("Error validating PIN. Please try again.")
    }
  }

  if (showPinDialog && !isUnlocked) {
    return (
      <div className="container py-12">
        <div className="max-w-md mx-auto">
          <Card>
            <CardHeader className="text-center">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Lock className="h-8 w-8 text-primary" />
              </div>
              <CardTitle>Course Access Required</CardTitle>
              <p className="text-muted-foreground">Enter the course PIN to access {course.title}</p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePinSubmit} className="space-y-4">
                <div>
                  <Input
                    type="password"
                    placeholder="Enter course PIN"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    className="text-center text-lg tracking-widest"
                    maxLength={4}
                  />
                  <p className="text-xs text-muted-foreground mt-2 text-center">
                    Hint: All course PINs are set to 1111
                  </p>
                </div>
                <Button type="submit" className="w-full">
                  Access Course
                </Button>
              </form>
              <div className="mt-4 text-center">
                <Button variant="ghost" asChild>
                  <Link href={`/courses/${params.courseId}`}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Course Overview
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const currentModuleData = course.modules.find((m) => m.id === currentModule)
  const completedModules = course.modules.filter((m) => m.completed).length
  const progressPercentage = (completedModules / course.modules.length) * 100

  return (
    <div className="container py-8">
      <div className="max-w-6xl mx-auto">
        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center space-x-2">
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={`/courses/${params.courseId}`}>
                      <ArrowLeft className="h-4 w-4 mr-2" />
                      Back
                    </Link>
                  </Button>
                </div>
                <CardTitle className="flex items-center space-x-2">
                  <course.icon className="h-5 w-5" />
                  <span className="text-lg">{course.title}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span>Progress</span>
                      <span>
                        {completedModules}/{course.modules.length}
                      </span>
                    </div>
                    <Progress value={progressPercentage} className="h-2" />
                  </div>

                  <div className="space-y-2">
                    {course.modules.map((module) => (
                      <div
                        key={module.id}
                        className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                          currentModule === module.id ? "bg-primary/10 border-primary" : "hover:bg-muted/50"
                        } ${module.locked ? "opacity-50" : ""}`}
                        onClick={() => !module.locked && setCurrentModule(module.id)}
                      >
                        <div className="flex items-center space-x-3">
                          {module.completed ? (
                            <CheckCircle className="h-5 w-5 text-green-500" />
                          ) : module.locked ? (
                            <Lock className="h-5 w-5 text-muted-foreground" />
                          ) : (
                            <Play className="h-5 w-5 text-primary" />
                          )}
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-sm truncate">{module.title}</h4>
                            <p className="text-xs text-muted-foreground">{module.duration}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center space-x-2">
                      <BookOpen className="h-5 w-5" />
                      <span>{currentModuleData?.title}</span>
                    </CardTitle>
                    <div className="flex items-center space-x-4 text-sm text-muted-foreground mt-2">
                      <div className="flex items-center space-x-1">
                        <Clock className="h-4 w-4" />
                        <span>{currentModuleData?.duration}</span>
                      </div>
                      <Badge variant={currentModuleData?.completed ? "default" : "secondary"}>
                        {currentModuleData?.completed ? "Completed" : "In Progress"}
                      </Badge>
                    </div>
                  </div>

                  {currentModuleData && !currentModuleData.completed && (
                    <Button
                      onClick={() => {
                        // Mark module as completed
                        const updatedModules = course.modules.map((m) =>
                          m.id === currentModule ? { ...m, completed: true } : m,
                        )
                        // Update the course modules (in a real app, this would be saved to a database)
                        console.log("Module completed:", currentModuleData.title)
                      }}
                    >
                      Mark Complete
                    </Button>
                  )}
                </div>
              </CardHeader>

              <CardContent>
                <div className="course-content">
                  <div className="prose prose-lg dark:prose-invert max-w-none">
                    {currentModuleData?.content.split("\n").map((line, index) => {
                      if (line.startsWith("# ")) {
                        return (
                          <h1 key={index} className="text-3xl font-bold mb-6 text-primary">
                            {line.substring(2)}
                          </h1>
                        )
                      } else if (line.startsWith("## ")) {
                        return (
                          <h2 key={index} className="text-2xl font-semibold mb-4 text-primary">
                            {line.substring(3)}
                          </h2>
                        )
                      } else if (line.startsWith("### ")) {
                        return (
                          <h3 key={index} className="text-xl font-medium mb-3">
                            {line.substring(4)}
                          </h3>
                        )
                      } else if (line.startsWith("- ") || line.startsWith("* ")) {
                        return (
                          <li key={index} className="mb-1">
                            {line.substring(2)}
                          </li>
                        )
                      } else if (line.startsWith("✅ ")) {
                        return (
                          <div key={index} className="flex items-center space-x-2 mb-2">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <span>{line.substring(2)}</span>
                          </div>
                        )
                      } else if (line.trim() === "") {
                        return <br key={index} />
                      } else if (line.startsWith("```")) {
                        return null // Handle code blocks separately if needed
                      } else {
                        return (
                          <p key={index} className="mb-4 leading-relaxed">
                            {line}
                          </p>
                        )
                      }
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Course AI Assistant */}
      <CourseAIAssistant courseTitle={course.title} courseContent={currentModuleData?.content} />
    </div>
  )
}
