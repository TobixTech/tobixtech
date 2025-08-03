"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, Download, ExternalLink, ArrowRight, ArrowLeft, Code, Mail } from "lucide-react"
import { ModuleSurvey } from "@/components/module-survey"

const modules = [
  {
    id: 1,
    title: "HTML5 Fundamentals",
    completed: false,
    content: {
      title: "Building the Foundation with HTML5",
      description:
        "Learn the building blocks of web development with modern HTML5. We'll cover semantic elements, forms, and best practices.",
      learningObjectives: [
        "Understanding HTML5 semantic elements",
        "Creating accessible web forms",
        "Using multimedia elements",
        "HTML5 best practices and validation",
      ],
      steps: [
        {
          title: "HTML5 Document Structure",
          content:
            "Every HTML5 document starts with <!DOCTYPE html> and follows a specific structure. The semantic elements like <header>, <nav>, <main>, <section>, and <footer> provide meaning to your content.",
          tips: "Always use semantic HTML elements instead of generic divs when possible. This improves accessibility and SEO.",
        },
        {
          title: "Forms and Input Types",
          content:
            "HTML5 introduced new input types like email, tel, date, and color. These provide built-in validation and better user experience on mobile devices.",
          tips: "Use the appropriate input type for each field. This enables better keyboard layouts on mobile devices.",
        },
        {
          title: "Multimedia Elements",
          content:
            "The <video> and <audio> elements allow you to embed media directly without plugins. Always provide fallback content and multiple format options.",
          tips: "Include captions and transcripts for accessibility. Use the 'controls' attribute to give users playback control.",
        },
        {
          title: "Accessibility Best Practices",
          content:
            "Use proper heading hierarchy (h1-h6), alt attributes for images, and ARIA labels where needed. Semantic HTML is the foundation of accessible web development.",
          tips: "Test your HTML with screen readers and keyboard navigation to ensure it's truly accessible.",
        },
      ],
    },
    survey: [
      {
        question: "What is the correct DOCTYPE declaration for HTML5?",
        options: [
          '<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01//EN">',
          "<!DOCTYPE html>",
          "<!DOCTYPE HTML5>",
          "<DOCTYPE html5>",
        ],
        correct: 1,
      },
      {
        question: "Which HTML5 element is best for the main content of a page?",
        options: ["<div>", "<section>", "<main>", "<content>"],
        correct: 2,
      },
      {
        question: "What's the benefit of using semantic HTML elements?",
        options: [
          "They make the page load faster",
          "They improve accessibility and SEO",
          "They reduce file size",
          "They work only in modern browsers",
        ],
        correct: 1,
      },
    ],
  },
  {
    id: 2,
    title: "CSS3 & Responsive Design",
    completed: false,
    content: {
      title: "Styling and Layout with Modern CSS",
      description: "Master CSS3 features including Flexbox, Grid, animations, and responsive design principles.",
      learningObjectives: [
        "CSS3 selectors and properties",
        "Flexbox and Grid layouts",
        "Responsive design with media queries",
        "CSS animations and transitions",
      ],
      steps: [
        {
          title: "CSS3 Selectors and Properties",
          content:
            "CSS3 introduced powerful selectors like :nth-child(), :not(), and attribute selectors. New properties include border-radius, box-shadow, and gradients.",
          tips: "Use CSS custom properties (variables) to maintain consistent colors and spacing throughout your design.",
        },
        {
          title: "Flexbox Layout",
          content:
            "Flexbox is perfect for one-dimensional layouts. Use display: flex on the parent and control alignment with justify-content and align-items.",
          tips: "Flexbox is ideal for navigation bars, card layouts, and centering content both horizontally and vertically.",
        },
        {
          title: "CSS Grid Layout",
          content:
            "Grid is designed for two-dimensional layouts. Define grid-template-columns and grid-template-rows to create complex layouts easily.",
          tips: "Use Grid for page layouts and Flexbox for component layouts. They work great together!",
        },
        {
          title: "Responsive Design",
          content:
            "Use mobile-first approach with min-width media queries. Design for small screens first, then enhance for larger screens.",
          tips: "Test your responsive design on real devices, not just browser dev tools. Use relative units like rem and em for scalability.",
        },
      ],
    },
    survey: [
      {
        question: "Which CSS property is used to create a flexible container?",
        options: ["display: block", "display: flex", "display: grid", "display: inline"],
        correct: 1,
      },
      {
        question: "What's the mobile-first approach in responsive design?",
        options: [
          "Design for desktop first, then mobile",
          "Design for mobile first, then larger screens",
          "Design only for mobile devices",
          "Use only max-width media queries",
        ],
        correct: 1,
      },
      {
        question: "Which layout method is best for two-dimensional layouts?",
        options: ["Flexbox", "Float", "CSS Grid", "Position absolute"],
        correct: 2,
      },
    ],
  },
  {
    id: 3,
    title: "JavaScript Basics",
    completed: false,
    content: {
      title: "Adding Interactivity with JavaScript",
      description: "Learn JavaScript fundamentals including variables, functions, events, and modern ES6+ features.",
      learningObjectives: [
        "JavaScript syntax and data types",
        "Functions and scope",
        "DOM manipulation",
        "ES6+ features (let, const, arrow functions, modules)",
      ],
      steps: [
        {
          title: "Variables and Data Types",
          content:
            "Use 'let' for variables that change and 'const' for constants. JavaScript has primitive types (string, number, boolean) and objects (arrays, objects, functions).",
          tips: "Avoid 'var' in modern JavaScript. Use 'const' by default and 'let' only when you need to reassign the variable.",
        },
        {
          title: "Functions and Scope",
          content:
            "Functions are first-class objects in JavaScript. Arrow functions provide shorter syntax and lexical 'this' binding.",
          tips: "Use arrow functions for short, simple functions and regular functions when you need 'this' context or hoisting.",
        },
        {
          title: "DOM Manipulation",
          content:
            "Use querySelector() and querySelectorAll() to select elements. Modify content with textContent, innerHTML, and style properties.",
          tips: "Always check if an element exists before manipulating it to avoid errors. Use event delegation for dynamic content.",
        },
        {
          title: "Modern JavaScript Features",
          content:
            "Template literals, destructuring, spread operator, and modules make JavaScript more powerful and readable.",
          tips: "Use template literals for string interpolation and destructuring to extract values from objects and arrays cleanly.",
        },
      ],
    },
    survey: [
      {
        question: "Which keyword should you use for variables that won't be reassigned?",
        options: ["var", "let", "const", "static"],
        correct: 2,
      },
      {
        question: "What's the modern way to select DOM elements?",
        options: ["getElementById()", "getElementsByClassName()", "querySelector()", "getElementsByTagName()"],
        correct: 2,
      },
      {
        question: "What's the benefit of arrow functions?",
        options: [
          "They're faster to execute",
          "They have shorter syntax and lexical 'this'",
          "They can only be used in classes",
          "They don't need parentheses",
        ],
        correct: 1,
      },
    ],
  },
  {
    id: 4,
    title: "DOM Manipulation",
    completed: false,
    content: {
      title: "Controlling Web Pages with JavaScript",
      description: "Master DOM manipulation techniques to create dynamic, interactive web pages.",
      learningObjectives: [
        "Selecting and modifying DOM elements",
        "Event handling and propagation",
        "Creating and removing elements dynamically",
        "Form validation and data handling",
      ],
      steps: [
        {
          title: "Element Selection and Modification",
          content:
            "Use querySelector for single elements and querySelectorAll for multiple elements. Modify content with textContent (safe) or innerHTML (for HTML content).",
          tips: "Use textContent when inserting user data to prevent XSS attacks. Only use innerHTML with trusted content.",
        },
        {
          title: "Event Handling",
          content:
            "Add event listeners with addEventListener(). Handle common events like click, submit, input, and load. Understand event bubbling and capturing.",
          tips: "Use event delegation to handle events on dynamically created elements. Attach the listener to a parent element.",
        },
        {
          title: "Dynamic Element Creation",
          content:
            "Create elements with createElement(), set properties, and append to the DOM with appendChild() or append().",
          tips: "Build complex elements in memory before adding to the DOM to improve performance. Use DocumentFragment for multiple elements.",
        },
        {
          title: "Form Handling",
          content:
            "Prevent default form submission, validate input data, and provide user feedback. Use FormData API for complex forms.",
          tips: "Always validate data on both client and server side. Client-side validation is for user experience, not security.",
        },
      ],
    },
    survey: [
      {
        question: "Which method is safer for inserting user-generated content?",
        options: ["innerHTML", "textContent", "outerHTML", "insertAdjacentHTML"],
        correct: 1,
      },
      {
        question: "What's event delegation?",
        options: [
          "Removing event listeners",
          "Handling events on parent elements for child elements",
          "Creating custom events",
          "Preventing event bubbling",
        ],
        correct: 1,
      },
      {
        question: "Why should you validate data on both client and server?",
        options: [
          "Client-side is for UX, server-side is for security",
          "It's not necessary to validate on both",
          "Server-side validation is optional",
          "Client-side validation is more secure",
        ],
        correct: 0,
      },
    ],
  },
  {
    id: 5,
    title: "Git & Version Control",
    completed: false,
    content: {
      title: "Managing Code with Git",
      description: "Learn essential Git commands and workflows for version control and collaboration.",
      learningObjectives: [
        "Git basics and repository setup",
        "Branching and merging strategies",
        "Collaborating with remote repositories",
        "Best practices for commit messages and workflow",
      ],
      steps: [
        {
          title: "Git Fundamentals",
          content:
            "Initialize repositories with 'git init', track changes with 'git add', and save snapshots with 'git commit'. Understand the three states: working directory, staging area, and repository.",
          tips: "Make small, focused commits with descriptive messages. This makes it easier to track changes and debug issues.",
        },
        {
          title: "Branching Strategy",
          content:
            "Create branches with 'git branch' and switch with 'git checkout' or 'git switch'. Use feature branches for new development and merge back to main.",
          tips: "Use descriptive branch names like 'feature/user-authentication' or 'bugfix/login-error'. Delete merged branches to keep your repository clean.",
        },
        {
          title: "Remote Repositories",
          content:
            "Connect to remote repositories with 'git remote add origin'. Push changes with 'git push' and pull updates with 'git pull'.",
          tips: "Always pull before pushing to avoid conflicts. Use 'git fetch' to see remote changes without merging them.",
        },
        {
          title: "Collaboration Workflow",
          content:
            "Use pull requests for code review. Follow a consistent workflow: create branch, make changes, commit, push, create pull request, review, merge.",
          tips: "Write clear pull request descriptions explaining what changed and why. Include screenshots for UI changes.",
        },
      ],
    },
    survey: [
      {
        question: "What are the three states in Git?",
        options: [
          "Local, remote, and cloud",
          "Working directory, staging area, and repository",
          "Add, commit, and push",
          "Branch, merge, and delete",
        ],
        correct: 1,
      },
      {
        question: "What's the purpose of feature branches?",
        options: [
          "To backup your code",
          "To work on new features without affecting main code",
          "To share code with others",
          "To create releases",
        ],
        correct: 1,
      },
      {
        question: "What should you do before pushing to a shared repository?",
        options: [
          "Create a new branch",
          "Delete old commits",
          "Pull the latest changes",
          "Reset your local repository",
        ],
        correct: 2,
      },
    ],
  },
  {
    id: 6,
    title: "Project Deployment",
    completed: false,
    content: {
      title: "Deploying Your Web Projects",
      description: "Learn how to deploy your websites and web applications to various hosting platforms.",
      learningObjectives: [
        "Understanding different hosting options",
        "Deploying static sites to Netlify/Vercel",
        "Setting up custom domains",
        "Basic performance optimization",
      ],
      steps: [
        {
          title: "Hosting Options Overview",
          content:
            "Static hosting (Netlify, Vercel, GitHub Pages) for frontend-only sites. VPS or cloud platforms (AWS, DigitalOcean) for full-stack applications.",
          tips: "Start with static hosting for learning projects. It's free, fast, and perfect for HTML/CSS/JavaScript sites.",
        },
        {
          title: "Deploying to Netlify",
          content:
            "Connect your GitHub repository to Netlify for automatic deployments. Configure build settings and environment variables as needed.",
          tips: "Use Netlify's form handling and serverless functions for adding backend functionality to static sites.",
        },
        {
          title: "Custom Domains and SSL",
          content:
            "Purchase a domain from a registrar, configure DNS settings to point to your hosting provider. Most modern hosts provide free SSL certificates.",
          tips: "Use a memorable domain name that reflects your brand. Enable HTTPS for security and SEO benefits.",
        },
        {
          title: "Performance Optimization",
          content:
            "Optimize images, minify CSS/JavaScript, enable compression, and use a CDN. Monitor performance with tools like Lighthouse.",
          tips: "Optimize for mobile first. Most users will access your site on mobile devices, so ensure it loads quickly on slower connections.",
        },
      ],
    },
    survey: [
      {
        question: "Which hosting option is best for HTML/CSS/JavaScript sites?",
        options: ["VPS hosting", "Static hosting (Netlify, Vercel)", "Dedicated servers", "WordPress hosting"],
        correct: 1,
      },
      {
        question: "What's the benefit of connecting your repository to your hosting provider?",
        options: [
          "Automatic backups",
          "Automatic deployments when you push code",
          "Better security",
          "Faster loading times",
        ],
        correct: 1,
      },
      {
        question: "Why is HTTPS important for websites?",
        options: [
          "It makes the site load faster",
          "It's required by law",
          "It provides security and SEO benefits",
          "It's only needed for e-commerce sites",
        ],
        correct: 2,
      },
    ],
  },
]

export default function WebDevelopmentContent() {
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
          <h1 className="text-4xl font-bold mb-4">Web Development Fundamentals</h1>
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
                  <Code className="h-5 w-5 mr-2" />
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
                  HTML Cheat Sheet
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start bg-transparent btn-hover">
                  <Download className="h-4 w-4 mr-2" />
                  CSS Reference Guide
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start bg-transparent btn-hover">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  MDN Web Docs
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start bg-transparent btn-hover">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Can I Use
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
