# Tobix Technology Website Management Guide

## 🚀 Complete Guide to Managing Your Website

This guide will teach you how to safely add, edit, and manage content on your Tobix Technology website without breaking any code.

---

## 📚 Table of Contents

1. [Adding New Courses](#adding-new-courses)
2. [Creating Blog Posts](#creating-blog-posts)
3. [Editing Existing Content](#editing-existing-content)
4. [Managing Course Content](#managing-course-content)
5. [Safety Guidelines](#safety-guidelines)
6. [Troubleshooting](#troubleshooting)
7. [Professional Tips](#professional-tips)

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

### Step 1: Update the Main Courses Page

**File to Edit:** `app/courses/page.tsx`

**What to Add:** Add your new course to the `courses` array:

\`\`\`typescript
const courses = [
  // ... existing courses
  {
    id: "your-course-slug",
    title: "Your Course Title",
    description: "Brief description of your course",
    price: 99, // Your course price
    duration: "8 weeks",
    level: "Beginner", // or "Intermediate" or "Advanced"
    image: "/placeholder.svg?height=200&width=300&text=Your+Course",
    category: "Marketing", // or "Development" or "Design"
    rating: 4.9,
    students: 1250,
    instructor: "Tobix Technology",
    features: [
      "Feature 1",
      "Feature 2", 
      "Feature 3"
    ],
    locked: true, // Set to true if course requires PIN
    pin: "your-pin-here" // Only if locked is true
  }
]
\`\`\`

### Step 2: Create Course Landing Page

**Create New File:** `app/courses/your-course-slug/page.tsx`

**Template to Use:**
\`\`\`typescript
"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Clock, Users, Star, Award, Lock, CheckCircle, Play, Download } from 'lucide-react'

export default function YourCoursePage() {
  const [pin, setPin] = useState("")
  const [isValidating, setIsValidating] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsValidating(true)
    setError("")

    try {
      const response = await fetch("/api/validate-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          pin, 
          courseId: "your-course-slug" 
        }),
      })

      const data = await response.json()

      if (data.valid) {
        router.push("/courses/your-course-slug/content")
      } else {
        setError("Invalid PIN. Please try again.")
      }
    } catch (error) {
      setError("Something went wrong. Please try again.")
    } finally {
      setIsValidating(false)
    }
  }

  return (
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-6xl mx-auto">
        {/* Course Header */}
        <div className="text-center mb-12">
          <Badge className="mb-4 bg-blue-500">Premium Course</Badge>
          <h1 className="text-4xl font-bold mb-4">Your Course Title</h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-6">
            Course description goes here
          </p>
        </div>

        {/* Course Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="text-center">
            <Clock className="h-8 w-8 mx-auto mb-2 text-blue-500" />
            <p className="text-sm text-gray-600 dark:text-gray-300">Duration</p>
            <p className="font-semibold">8 weeks</p>
          </div>
          <div className="text-center">
            <Users className="h-8 w-8 mx-auto mb-2 text-green-500" />
            <p className="text-sm text-gray-600 dark:text-gray-300">Students</p>
            <p className="font-semibold">1,250+</p>
          </div>
          <div className="text-center">
            <Star className="h-8 w-8 mx-auto mb-2 text-yellow-500" />
            <p className="text-sm text-gray-600 dark:text-gray-300">Rating</p>
            <p className="font-semibold">4.9/5</p>
          </div>
          <div className="text-center">
            <Award className="h-8 w-8 mx-auto mb-2 text-purple-500" />
            <p className="text-sm text-gray-600 dark:text-gray-300">Certificate</p>
            <p className="font-semibold">Included</p>
          </div>
        </div>

        {/* PIN Entry Form */}
        <Card className="max-w-md mx-auto">
          <CardHeader className="text-center">
            <Lock className="h-12 w-12 mx-auto mb-4 text-blue-500" />
            <CardTitle>Enter Course PIN</CardTitle>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              This is a premium course. Please enter your PIN to access the content.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <Input
                type="password"
                placeholder="Enter PIN"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                disabled={isValidating}
              />
              {error && (
                <p className="text-sm text-red-500">{error}</p>
              )}
              <Button 
                type="submit" 
                className="w-full" 
                disabled={isValidating || !pin}
              >
                {isValidating ? "Validating..." : "Access Course"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
\`\`\`

### Step 3: Create Course Content Page

**Create New File:** `app/courses/your-course-slug/content/page.tsx`

**Use the existing course content files as templates** (like `app/courses/google-ads-mastery/content/page.tsx`)

### Step 4: Update PIN Validation

**File to Edit:** `app/api/validate-pin/route.ts`

**Add your course PIN:**
\`\`\`typescript
const validPins: { [key: string]: string } = {
  "meta-facebook-ads": "123456",
  "web-development-fundamentals": "123456", 
  "react-nextjs-bootcamp": "123456",
  "google-ads-mastery": "1234",
  "pinterest-ads-pro": "1234",
  "snapchat-ads-advanced": "1234",
  "tiktok-ads-mastery": "1234",
  "your-course-slug": "your-pin-here" // Add this line
}
\`\`\`

---

## 📝 Creating Blog Posts

### Step 1: Understanding Blog Structure

**Blog files are located in:** `app/blog/`
- `page.tsx` - Main blog listing page
- `[id]/page.tsx` - Individual blog post page

### Step 2: Adding New Blog Posts

**File to Edit:** `app/blog/page.tsx`

**Add to the `blogPosts` array:**
\`\`\`typescript
const blogPosts = [
  // ... existing posts
  {
    id: "your-blog-post-slug",
    title: "Your Blog Post Title",
    excerpt: "Brief description of your blog post...",
    content: `Your full blog post content goes here. You can use markdown formatting.
  
  ## Subheading
  
  Your content with **bold text** and *italic text*.
  
  - List item 1
  - List item 2
  - List item 3
  `,
    author: "Tobix Technology",
    date: "2024-01-15",
    readTime: "5 min read",
    category: "Technology", // or "Marketing", "Design", etc.
    image: "/placeholder.svg?height=400&width=600&text=Blog+Post",
    tags: ["tag1", "tag2", "tag3"]
  }
]
\`\`\`

### Step 3: Blog Post Content Guidelines

**DO:**
- Use clear, engaging titles
- Write informative excerpts (150-200 characters)
- Include relevant tags and categories
- Use proper markdown formatting
- Add estimated read time
- Include high-quality images

**DON'T:**
- Use special characters in the `id` field
- Make excerpts too long
- Forget to add publication date
- Use low-quality or copyrighted images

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

### ⚠️ CRITICAL: What NOT to Touch

**NEVER edit these files unless you're a developer:**
- `package.json`
- `next.config.mjs`
- `tailwind.config.ts`
- `tsconfig.json`
- Any file in `components/ui/`
- Any file in `lib/`
- Any file in `hooks/`

### ✅ Safe Files to Edit

**These files are safe to modify:**
- `app/courses/page.tsx` (course listings)
- `app/blog/page.tsx` (blog posts)
- Course content files in `app/courses/[course-name]/content/page.tsx`
- `app/about/page.tsx`
- `app/contact/page.tsx`
- `WEBSITE_MANAGEMENT_GUIDE.md` (this file)

### 🔒 Before Making Changes

**Always:**
1. **Backup first:** Make a copy of the file before editing
2. **Test locally:** If possible, test changes on a development environment
3. **Small changes:** Make one change at a time
4. **Check syntax:** Ensure proper formatting and syntax
5. **Save frequently:** Save your work regularly

**Never:**
1. Delete entire sections of code
2. Change file extensions
3. Modify import statements
4. Edit TypeScript interfaces unless you understand them
5. Change component names or function names

---

## 🔧 Troubleshooting

### Common Issues and Solutions

#### Issue: "Build Failed" Error
**Cause:** Syntax error in your code
**Solution:**
1. Check for missing commas, brackets, or quotes
2. Ensure all strings are properly quoted
3. Verify array and object syntax
4. Revert to the last working version

#### Issue: Course Not Showing Up
**Cause:** Course not added to main courses array
**Solution:**
1. Check `app/courses/page.tsx`
2. Ensure your course is in the `courses` array
3. Verify the course `id` matches the folder name

#### Issue: PIN Not Working
**Cause:** PIN not added to validation system
**Solution:**
1. Check `app/api/validate-pin/route.ts`
2. Add your course and PIN to the `validPins` object
3. Ensure the course ID matches exactly

#### Issue: Blog Post Not Displaying
**Cause:** Blog post not added to blog array
**Solution:**
1. Check `app/blog/page.tsx`
2. Add your blog post to the `blogPosts` array
3. Verify the blog post `id` is unique

### Emergency Recovery

**If something breaks:**
1. **Don't panic** - most issues are fixable
2. **Revert changes** - Go back to the last working version
3. **Check the error message** - It usually tells you what's wrong
4. **Ask for help** - Contact your developer if needed

---

## 💡 Professional Tips

### Content Creation Best Practices

#### For Courses:
- **Clear Learning Objectives:** Define what students will learn
- **Progressive Difficulty:** Start easy, build complexity
- **Practical Examples:** Include real-world applications
- **Interactive Elements:** Use surveys and quizzes
- **Professional Presentation:** Maintain consistent formatting

#### For Blog Posts:
- **SEO-Friendly Titles:** Use keywords naturally
- **Engaging Introductions:** Hook readers immediately
- **Scannable Content:** Use headings, bullets, and short paragraphs
- **Call-to-Actions:** Guide readers to next steps
- **Regular Updates:** Keep content fresh and relevant

### Maintenance Schedule

#### Weekly:
- Review new blog post ideas
- Check course completion rates
- Monitor user feedback

#### Monthly:
- Update course content based on feedback
- Add new blog posts
- Review and update pricing
- Check for broken links or issues

#### Quarterly:
- Major content updates
- New course development
- Site performance review
- SEO optimization

### Growth Strategies

#### Content Marketing:
- Create valuable, educational content
- Share expertise through blog posts
- Develop comprehensive course materials
- Build authority in your niche

#### User Experience:
- Keep navigation simple and intuitive
- Ensure fast loading times
- Make content easily accessible
- Provide clear value propositions

#### Community Building:
- Engage with students and readers
- Respond to comments and feedback
- Create discussion opportunities
- Build email lists for updates

---

## 📞 Getting Help

### When to Ask for Developer Help

**Contact a developer if you need to:**
- Add new functionality
- Modify the site structure
- Fix technical errors you can't resolve
- Integrate new tools or services
- Optimize site performance

### Self-Help Resources

**Before asking for help:**
1. Check this guide thoroughly
2. Look at existing examples in the code
3. Search for similar issues online
4. Try reverting to a working version

### Documentation

**Keep track of:**
- Changes you make and when
- Course PINs and access codes
- Blog post publication schedule
- User feedback and requests
- Performance metrics and goals

---

## 🎯 Final Reminders

### Success Checklist

- [ ] Always backup before making changes
- [ ] Test changes in small increments
- [ ] Keep content professional and valuable
- [ ] Maintain consistent formatting
- [ ] Update this guide when you learn new processes
- [ ] Monitor site performance regularly
- [ ] Engage with your audience
- [ ] Keep learning and improving

### Quality Standards

**Maintain these standards:**
- **Professional presentation** in all content
- **Accurate information** in courses and blog posts
- **Consistent branding** across all materials
- **User-friendly navigation** and experience
- **Regular updates** and fresh content
- **Responsive design** for all devices
- **Fast loading times** and performance

---

**Remember:** This website represents your brand and expertise. Every piece of content should reflect the high-quality, professional standards that Tobix Technology is known for.

**Happy content creating! 🚀**
