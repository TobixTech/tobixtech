"use client"

import { useState } from "react"
import { useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Bot, Play, CheckCircle, Lock, ArrowLeft, ArrowRight } from "lucide-react"
import { CourseAIAssistant } from "@/components/course-ai-assistant"
import Link from "next/link"

const courseContent = {
  "google-ads-mastery": {
    title: "Google Ads Complete Mastery",
    modules: [
      {
        id: 1,
        title: "Google Ads Fundamentals & Account Setup",
        duration: "2 hours",
        lessons: 8,
        completed: true,
        content: `# Google Ads Fundamentals & Account Setup

## Welcome to Google Ads Mastery!

In this comprehensive module, you'll learn the foundation of Google Ads and set up your account for success.

### What You'll Learn:
- Understanding the Google Ads ecosystem
- Account structure best practices  
- Billing and payment setup
- Google Ads policies and compliance

### Key Concepts:

**Google Ads Ecosystem Overview:**
Google Ads is Google's online advertising platform where businesses pay to display brief advertisements, service offerings, product listings, or videos to web users.

**Account Structure:**
- **Account Level**: Your Google Ads account
- **Campaign Level**: Where you set budgets and targeting
- **Ad Group Level**: Where you group related ads and keywords
- **Ad Level**: Individual advertisements

### Best Practices:
1. Use clear, descriptive campaign names
2. Organize ad groups by theme
3. Set appropriate budgets based on goals
4. Enable conversion tracking from day one

### Next Steps:
Complete the account setup checklist and move to the next module to start creating your first search campaign.`,
      },
      {
        id: 2,
        title: "Google Search Ads Mastery",
        duration: "3 hours",
        lessons: 12,
        completed: false,
        content: `# Google Search Ads Mastery

## Creating High-Converting Search Campaigns

Search ads are the foundation of Google Ads success. Learn to create campaigns that dominate the search results.

### Module Overview:
- Keyword research and match types
- Ad copy writing and extensions
- Bidding strategies and optimization
- Quality Score improvement
- Negative keyword management

### Keyword Research Process:

**Step 1: Brainstorm Seed Keywords**
Start with basic terms related to your business.

**Step 2: Use Keyword Planner**
Google's free tool for keyword research and traffic estimates.

**Step 3: Analyze Competition**
Look at what competitors are bidding on.

### Match Types Explained:

**Broad Match**: Reaches the widest audience
**Phrase Match**: More control than broad match
**Exact Match**: Most control and relevance
**Negative Match**: Prevents ads from showing

### Ad Copy Best Practices:
1. Include keywords in headlines
2. Use compelling calls-to-action
3. Highlight unique selling propositions
4. Test multiple variations

This module includes hands-on exercises to create your first search campaign.`,
      },
      // Add more modules as needed
    ],
  },
  // Add other courses
}

export default function CourseContentPage() {
  const params = useParams()
  const [currentModule, setCurrentModule] = useState(0)
  const [showAI, setShowAI] = useState(false)
  const [progress, setProgress] = useState(15)

  const courseId = params.courseId as string
  const course = courseContent[courseId as keyof typeof courseContent]

  if (!course) {
    return (
      <div className="min-h-screen pt-16 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Course Content Not Found</h1>
          <Button asChild>
            <Link href="/courses">Back to Courses</Link>
          </Button>
        </div>
      </div>
    )
  }

  const currentModuleData = course.modules[currentModule]

  return (
    <div className="min-h-screen pt-16 bg-muted/30">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold">{course.title}</h1>
              <p className="text-muted-foreground">
                Module {currentModule + 1} of {course.modules.length}
              </p>
            </div>
            <Button
              onClick={() => setShowAI(true)}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
            >
              <Bot className="h-4 w-4 mr-2" />
              Ask AI
            </Button>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Course Progress</span>
              <span>{progress}% Complete</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar - Module List */}
          <div className="lg:col-span-1">
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle className="text-lg">Course Modules</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {course.modules.map((module, index) => (
                  <button
                    key={module.id}
                    onClick={() => setCurrentModule(index)}
                    className={`w-full text-left p-3 rounded-lg border transition-all ${
                      currentModule === index
                        ? "bg-primary text-primary-foreground border-primary"
                        : "hover:bg-accent border-border"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-sm">Module {module.id}</span>
                      {module.completed ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : (
                        <Lock className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="text-xs opacity-80 mb-1">{module.title}</div>
                    <div className="text-xs opacity-60">
                      {module.duration} • {module.lessons} lessons
                    </div>
                  </button>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader className="border-b">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl">{currentModuleData.title}</CardTitle>
                    <div className="flex items-center space-x-4 text-sm text-muted-foreground mt-2">
                      <span>{currentModuleData.duration}</span>
                      <span>{currentModuleData.lessons} lessons</span>
                      <Badge variant={currentModuleData.completed ? "default" : "secondary"}>
                        {currentModuleData.completed ? "Completed" : "In Progress"}
                      </Badge>
                    </div>
                  </div>
                  <Button variant="outline" size="sm">
                    <Play className="h-4 w-4 mr-2" />
                    Watch Video
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="p-8">
                <div className="prose prose-slate dark:prose-invert max-w-none">
                  <div
                    dangerouslySetInnerHTML={{
                      __html: currentModuleData.content
                        .replace(/\n/g, "<br>")
                        .replace(/###/g, "<h3>")
                        .replace(/##/g, "<h2>")
                        .replace(/#/g, "<h1>"),
                    }}
                  />
                </div>
              </CardContent>

              {/* Navigation */}
              <div className="border-t p-6">
                <div className="flex justify-between">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentModule(Math.max(0, currentModule - 1))}
                    disabled={currentModule === 0}
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Previous Module
                  </Button>

                  <Button
                    onClick={() => setCurrentModule(Math.min(course.modules.length - 1, currentModule + 1))}
                    disabled={currentModule === course.modules.length - 1}
                  >
                    Next Module
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>

      <CourseAIAssistant
        courseTitle={course.title}
        moduleTitle={currentModuleData.title}
        isOpen={showAI}
        onClose={() => setShowAI(false)}
      />
    </div>
  )
}
