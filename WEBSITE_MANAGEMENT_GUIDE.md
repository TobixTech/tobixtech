# TobixTech Website - Complete Management Guide

This comprehensive guide will teach you how to manage, update, and expand your TobixTech website without breaking any existing functionality.

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Adding New Courses](#adding-new-courses)
3. [Creating Blog Posts](#creating-blog-posts)
4. [Managing Content](#managing-content)
5. [Customizing Design](#customizing-design)
6. [AI Assistant Management](#ai-assistant-management)
7. [Safety Guidelines](#safety-guidelines)
8. [Troubleshooting](#troubleshooting)

---

## 🏗️ Project Overview

### File Structure
\`\`\`
tobix-tech-portfolio/
├── app/                          # Main application pages
│   ├── courses/                  # Course system
│   ├── blog/                     # Blog system
│   ├── tobix-ai/                 # AI chat system
│   ├── api/                      # Backend API routes
│   └── globals.css               # Global styles
├── components/                   # Reusable components
│   ├── ui/                       # UI components (DON'T MODIFY)
│   ├── navigation.tsx            # Main navigation
│   ├── footer.tsx                # Website footer
│   └── theme-toggle.tsx          # Dark/light mode
└── middleware.ts                 # Security & routing
\`\`\`

### Key Technologies
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type-safe JavaScript
- **Tailwind CSS** - Utility-first CSS framework
- **shadcn/ui** - Modern UI components
- **Gemini AI** - Powers the AI assistant

---

## 📚 Adding New Courses

### Step 1: Plan Your Course

Before coding, plan:
- Course title and description
- Price point
- PIN codes for access
- Module structure
- Learning objectives
- Survey questions

### Step 2: Add Course to Main Listing

Edit `app/courses/page.tsx` and add your course to the `courses` array:

\`\`\`tsx
const courses = [
  // ... existing courses
  {
    id: "your-new-course-id",
    title: "Your Course Title",
    description: "Detailed course description that explains what students will learn",
    price: "$99",
    duration: "8 weeks",
    level: "Beginner", // or "Intermediate", "Advanced"
    modules: [
      "Module 1: Introduction",
      "Module 2: Core Concepts",
      "Module 3: Advanced Techniques",
      "Module 4: Real-world Applications",
      "Module 5: Best Practices"
    ],
    features: [
      "Step-by-step tutorials",
      "Practical exercises",
      "Expert guidance",
      "Certificate of completion"
    ]
  }
]
\`\`\`

### Step 3: Create Course PIN Entry Page

Create `app/courses/your-new-course-id/page.tsx`:

\`\`\`tsx
"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Lock, BookOpen, Clock, Users } from 'lucide-react'

const courseData = {
  title: "Your Course Title",
  description: "Detailed description of what the course covers",
  price: "$99",
  duration: "8 weeks",
  level: "Beginner",
  modules: [
    "Module 1: Introduction",
    "Module 2: Core Concepts",
    // ... add all modules
  ]
}

export default function CourseAccessPage() {
  const [pin, setPin] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      const response = await fetch("/api/validate-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          pin: pin.trim(), 
          courseId: "your-new-course-id" 
        }),
      })

      const data = await response.json()

      if (data.success) {
        router.push("/courses/your-new-course-id/content")
      } else {
        setError("Invalid PIN. Please check your PIN and try again.")
      }
    } catch (error) {
      setError("Something went wrong. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen pt-16 bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Course Info Section */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            {courseData.title}
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-6">
            {courseData.description}
          </p>
          
          <div className="flex flex-wrap justify-center gap-4 mb-8">
            <Badge variant="secondary" className="flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              {courseData.level}
            </Badge>
            <Badge variant="secondary" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              {courseData.duration}
            </Badge>
            <Badge variant="secondary" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              {courseData.price}
            </Badge>
          </div>
        </div>

        {/* PIN Entry Form */}
        <Card className="max-w-md mx-auto">
          <CardHeader className="text-center">
            <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock className="h-8 w-8 text-blue-600 dark:text-blue-400" />
            </div>
            <CardTitle>Enter Course PIN</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                type="text"
                placeholder="Enter your PIN"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="text-center text-lg"
                disabled={isLoading}
              />
              
              {error && (
                <p className="text-red-500 text-sm text-center">{error}</p>
              )}
              
              <Button 
                type="submit" 
                className="w-full" 
                disabled={isLoading || !pin.trim()}
              >
                {isLoading ? "Validating..." : "Access Course"}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Don't have a PIN?
              </p>
              <Button
                variant="outline"
                onClick={() => window.open("mailto:your-email@gmail.com?subject=Course PIN Request - Your Course Title", "_blank")}
              >
                Request PIN
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Course Modules Preview */}
        <div className="mt-12">
          <h2 className="text-2xl font-bold text-center mb-8">Course Modules</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {courseData.modules.map((module, index) => (
              <div key={index} className="flex items-center p-4 bg-white dark:bg-slate-800 rounded-lg shadow">
                <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center mr-3 text-sm font-bold">
                  {index + 1}
                </div>
                <span className="text-gray-900 dark:text-white">{module}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
\`\`\`

### Step 4: Add PIN to Validation System

Edit `app/api/validate-pin/route.ts` and add your course PIN:

\`\`\`tsx
const COURSE_PINS = {
  // ... existing courses
  "your-new-course-id": ["1234", "5678", "9999"], // Add your PINs here
}
\`\`\`

### Step 5: Create Course Content

Create `app/courses/your-new-course-id/content/page.tsx`:

\`\`\`tsx
"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { ModuleSurvey } from "@/components/module-survey"
import { CheckCircle, BookOpen, AlertCircle, Lightbulb } from 'lucide-react'

const modules = [
  {
    id: 1,
    title: "Module 1: Introduction to Your Topic",
    content: {
      title: "Getting Started with Your Topic",
      description: "Learn the fundamentals and set up your environment",
      learningObjectives: [
        "Understand basic concepts",
        "Set up development environment",
        "Create your first project",
        "Learn best practices"
      ],
      steps: [
        {
          title: "Understanding the Basics",
          content: "Start by understanding what your topic is about. This includes learning the core concepts, terminology, and how it fits into the broader ecosystem.",
          tips: "Take notes as you learn - this will help reinforce the concepts."
        },
        {
          title: "Setting Up Your Environment",
          content: "Before you can start working, you need to set up your development environment. This includes installing necessary tools and configuring your workspace.",
          tips: "Make sure to follow the setup instructions carefully to avoid issues later."
        },
        {
          title: "Your First Project",
          content: "Now that you have everything set up, let's create your first project. This will help you apply what you've learned and get hands-on experience.",
          tips: "Don't worry if it's not perfect - the goal is to learn and practice."
        }
      ]
    },
    survey: [
      {
        question: "What is the main purpose of this topic?",
        options: [
          "To make things complicated",
          "To solve specific problems efficiently",
          "To replace all existing solutions",
          "To create more work"
        ],
        correct: 1
      },
      {
        question: "What should you do before starting your first project?",
        options: [
          "Jump right in without preparation",
          "Set up your development environment properly",
          "Skip the learning phase",
          "Copy someone else's work"
        ],
        correct: 1
      }
    ]
  },
  // Add more modules following the same structure
]

export default function CourseContent() {
  const [currentModule, setCurrentModule] = useState(0)
  const [completedModules, setCompletedModules] = useState<number[]>([])
  const [showSurvey, setShowSurvey] = useState(false)

  const handleModuleComplete = (moduleId: number) => {
    if (!completedModules.includes(moduleId)) {
      setCompletedModules([...completedModules, moduleId])
    }
    setShowSurvey(false)
    
    // Move to next module if available
    if (currentModule < modules.length - 1) {
      setCurrentModule(currentModule + 1)
    }
  }

  const progress = (completedModules.length / modules.length) * 100

  return (
    <div className="min-h-screen pt-16 bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Course Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Your Course Title
          </h1>
          <div className="flex items-center justify-center gap-4 mb-6">
            <Badge variant="secondary">
              Module {currentModule + 1} of {modules.length}
            </Badge>
            <Badge variant="secondary">
              {completedModules.length} Completed
            </Badge>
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
              {completedModules.includes(module.id) && (
                <CheckCircle className="h-4 w-4 text-green-500" />
              )}
              Module {module.id}
            </Button>
          ))}
        </div>

        {/* Current Module Content */}
        {!showSurvey ? (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-6 w-6 text-blue-500" />
                {modules[currentModule].title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-xl font-semibold mb-2">
                  {modules[currentModule].content.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-300 mb-4">
                  {modules[currentModule].content.description}
                </p>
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
                  <div key={index} className="border-l-4 border-blue-500 pl-4">
                    <h5 className="font-semibold text-lg mb-2">{step.title}</h5>
                    <p className="text-gray-700 dark:text-gray-300 mb-3">
                      {step.content}
                    </p>
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Lightbulb className="h-4 w-4 text-yellow-600" />
                        <span className="font-medium text-yellow-800 dark:text-yellow-200">
                          Pro Tip
                        </span>
                      </div>
                      <p className="text-yellow-700 dark:text-yellow-300 text-sm">
                        {step.tips}
                      </p>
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
                  className="bg-blue-500 hover:bg-blue-600"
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
\`\`\`

---

## 📝 Creating Blog Posts

### Step 1: Understanding the Blog System

The blog system is located in `app/blog/` and consists of:
- `page.tsx` - Blog listing page
- `[id]/page.tsx` - Individual blog post page
- `loading.tsx` - Loading component

### Step 2: Adding New Blog Posts

Edit `app/blog/page.tsx` and add your post to the `blogPosts` array:

\`\`\`tsx
const blogPosts = [
  // ... existing posts
  {
    id: "your-blog-post-slug",
    title: "Your Blog Post Title",
    excerpt: "A compelling excerpt that summarizes your post and encourages readers to click.",
    content: `
# Your Blog Post Title

## Introduction

Start with an engaging introduction that hooks your readers.

## Main Content

### Subheading 1

Your content here. You can use:
- Bullet points
- **Bold text**
- *Italic text*
- [Links](https://example.com)

### Subheading 2

More content with examples:

\`\`\`javascript
// Code examples
function example() {
  console.log("Hello, world!");
}
\`\`\`

## Conclusion

Wrap up your post with key takeaways and next steps.
    `,
    author: "Your Name",
    date: "2024-01-15",
    readTime: "5 min read",
    tags: ["Web Development", "Tutorial", "JavaScript"],
    image: "/placeholder.svg?height=400&width=600&text=Blog+Post+Image"
  }
]
\`\`\`

### Step 3: Blog Post Best Practices

**Title Guidelines:**
- Keep titles under 60 characters
- Use action words and numbers
- Make them specific and valuable

**Content Structure:**
- Start with a hook
- Use subheadings for easy scanning
- Include code examples when relevant
- End with actionable takeaways

**SEO Optimization:**
- Use relevant tags
- Include meta descriptions
- Optimize images with alt text

---

## 🎨 Customizing Design

### Colors and Branding

Edit `app/globals.css` to change colors:

\`\`\`css
:root {
  --primary: 221.2 83.2% 53.3%;     /* Main blue */
  --secondary: 210 40% 96%;          /* Light gray */
  --accent: 210 40% 96%;             /* Accent color */
  --destructive: 0 84.2% 60.2%;      /* Red for errors */
}

[data-theme="dark"] {
  --primary: 217.2 91.2% 59.8%;     /* Lighter blue for dark mode */
  --secondary: 217.2 32.6% 17.5%;   /* Dark gray */
}
\`\`\`

### Typography

Add custom fonts in `app/layout.tsx`:

\`\`\`tsx
import { Inter, Poppins } from 'next/font/google'

const inter = Inter({ subsets: ['latin'] })
const poppins = Poppins({ 
  weight: ['400', '600', '700'],
  subsets: ['latin'] 
})
\`\`\`

### Component Styling

Use Tailwind classes for consistent styling:

\`\`\`tsx
// Professional card styling
<Card className="shadow-lg border-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl">

// Gradient backgrounds
<div className="bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-slate-900 dark:to-slate-800">

// Button variations
<Button className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600">
\`\`\`

---

## 🤖 AI Assistant Management

### Improving AI Responses

Edit `app/api/chat/route.ts` to enhance the AI context:

\`\`\`tsx
const context = `You are Tobix AI, an elite assistant specializing in:

EXPERTISE AREAS:
🚀 WEB DEVELOPMENT:
- Add specific technologies you want the AI to focus on
- Include latest trends and best practices
- Mention your preferred frameworks and tools

💰 DIGITAL MARKETING:
- Add specific platforms and strategies
- Include compliance and safety guidelines
- Mention your target audience and industry focus

RESPONSE STYLE:
- Be professional yet approachable
- Provide actionable advice
- Include specific examples
- Mention potential pitfalls
- Suggest best practices

Current question: ${message}`
\`\`\`

### Customizing AI Personality

Adjust the AI's personality by modifying:
- **Temperature** (0.1-1.0): Lower = more focused, Higher = more creative
- **Max tokens**: Longer or shorter responses
- **System prompts**: AI's knowledge and behavior

### Adding New AI Features

You can extend the AI with:
- File upload capabilities
- Image analysis
- Code review features
- Integration with external APIs

---

## 🛡️ Safety Guidelines

### What NOT to Touch

**Never modify these files directly:**
- `components/ui/*` - These are shadcn components
- `middleware.ts` - Security configurations
- `next.config.mjs` - Build configurations
- `tailwind.config.ts` - Unless you know what you're doing

### Safe Modification Areas

**Always safe to edit:**
- Course content files
- Blog post content
- Color variables in `globals.css`
- Navigation items in `components/navigation.tsx`
- Footer content in `components/footer.tsx`

### Testing Your Changes

**Before deploying:**
1. Test in development mode: `npm run dev`
2. Check all pages load correctly
3. Test responsive design on mobile
4. Verify dark/light mode works
5. Test course PIN validation
6. Check AI chat functionality

### Backup Strategy

**Before making changes:**
1. Create a backup of your current code
2. Use version control (Git) to track changes
3. Test changes in a development environment first
4. Keep a list of what you modified

---

## 🔧 Troubleshooting

### Common Issues and Solutions

**Course PIN not working:**
1. Check `app/api/validate-pin/route.ts` for correct PIN
2. Verify course ID matches exactly
3. Clear browser cookies and try again

**AI chat not responding:**
1. Check API key in `app/api/chat/route.ts`
2. Verify internet connection
3. Check browser console for errors

**Styling issues:**
1. Clear browser cache
2. Check for typos in class names
3. Verify Tailwind classes are valid

**Build errors:**
1. Check for TypeScript errors
2. Verify all imports are correct
3. Run `npm run build` to see specific errors

### Getting Help

**When you need assistance:**
1. Check this guide first
2. Look at existing code patterns
3. Search for similar implementations in the codebase
4. Test changes incrementally

### Performance Optimization

**Keep your site fast:**
- Optimize images before uploading
- Keep course content concise
- Use lazy loading for heavy components
- Monitor Core Web Vitals

---

## 📈 Advanced Features

### Adding Analytics

To track user behavior:

\`\`\`tsx
// Add to app/layout.tsx
import { Analytics } from '@vercel/analytics/react'

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  )
}
\`\`\`

### SEO Optimization

Add meta tags to pages:

\`\`\`tsx
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Your Page Title',
  description: 'Your page description',
  keywords: 'relevant, keywords, here',
  openGraph: {
    title: 'Your Page Title',
    description: 'Your page description',
    images: ['/your-image.jpg'],
  },
}
\`\`\`

### Database Integration

For dynamic content, consider adding:
- Supabase for user data
- Prisma for database management
- Authentication systems

---

## 🚀 Deployment

### Pre-deployment Checklist

- [ ] All courses have proper PIN validation
- [ ] AI chat is working correctly
- [ ] All pages load without errors
- [ ] Responsive design works on mobile
- [ ] Dark/light mode functions properly
- [ ] All links work correctly
- [ ] Images load properly
- [ ] Forms submit successfully

### Environment Variables

Set these in your hosting platform:
\`\`\`
GEMINI_API_KEY=your_api_key_here
NODE_ENV=production
\`\`\`

### Build Commands

\`\`\`bash
npm run build    # Build for production
npm run start    # Start production server
npm run dev      # Development server
\`\`\`

---

## 📞 Support

If you encounter issues:

1. **Check this guide** - Most common tasks are covered
2. **Review existing code** - Look for similar patterns
3. **Test incrementally** - Make small changes and test
4. **Keep backups** - Always have a working version to fall back to

Remember: The key to successful website management is making small, tested changes rather than large modifications all at once.

---

**Happy coding! 🎉**

*This guide will help you maintain and grow your TobixTech website while keeping it professional and functional.*
