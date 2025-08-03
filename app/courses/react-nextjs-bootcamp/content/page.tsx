"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, Download, ExternalLink, ArrowRight, ArrowLeft, Zap, Mail } from "lucide-react"
import { ModuleSurvey } from "@/components/module-survey"

const modules = [
  {
    id: 1,
    title: "React Fundamentals",
    completed: false,
    content: {
      title: "Getting Started with React",
      description: "Learn the core concepts of React including components, JSX, props, and state management.",
      learningObjectives: [
        "Understanding React components and JSX",
        "Working with props and state",
        "Event handling in React",
        "Component lifecycle and hooks",
      ],
      steps: [
        {
          title: "What is React?",
          content:
            "React is a JavaScript library for building user interfaces. It uses a component-based architecture where you build encapsulated components that manage their own state.",
          tips: "Think of React components like custom HTML elements that you can reuse throughout your application.",
        },
        {
          title: "JSX Syntax",
          content:
            "JSX allows you to write HTML-like syntax in JavaScript. It gets compiled to React.createElement() calls. Remember to use className instead of class and camelCase for attributes.",
          tips: "JSX expressions must be wrapped in parentheses when spanning multiple lines. Use fragments (<></>) to return multiple elements.",
        },
        {
          title: "Props and State",
          content:
            "Props are read-only data passed from parent to child components. State is mutable data that belongs to a component and can trigger re-renders when changed.",
          tips: "Keep state as minimal as possible. Derive computed values from existing state rather than storing them separately.",
        },
        {
          title: "React Hooks",
          content:
            "Hooks like useState and useEffect let you use state and lifecycle features in functional components. They must be called at the top level of your component.",
          tips: "Use the dependency array in useEffect to control when effects run. Empty array means run once, no array means run on every render.",
        },
      ],
    },
    survey: [
      {
        question: "What is JSX?",
        options: [
          "A new programming language",
          "HTML-like syntax for JavaScript",
          "A CSS framework",
          "A database query language",
        ],
        correct: 1,
      },
      {
        question: "What's the difference between props and state?",
        options: [
          "Props are mutable, state is immutable",
          "Props are for styling, state is for data",
          "Props are read-only from parent, state is mutable within component",
          "There's no difference",
        ],
        correct: 2,
      },
      {
        question: "Where should React hooks be called?",
        options: ["Inside loops", "Inside conditions", "At the top level of the component", "Inside event handlers"],
        correct: 2,
      },
    ],
  },
  {
    id: 2,
    title: "Component Architecture",
    completed: false,
    content: {
      title: "Building Scalable Component Systems",
      description: "Learn how to structure and organize React components for maintainable applications.",
      learningObjectives: [
        "Component composition patterns",
        "Prop drilling and context API",
        "Higher-order components and render props",
        "Component testing strategies",
      ],
      steps: [
        {
          title: "Component Composition",
          content:
            "Build complex UIs by composing simple components. Use the children prop to create flexible, reusable components that can wrap other content.",
          tips: "Favor composition over inheritance. Create small, focused components that do one thing well.",
        },
        {
          title: "Managing Component State",
          content:
            "Lift state up to the nearest common ancestor when multiple components need to share state. Use React Context for deeply nested prop passing.",
          tips: "Don't overuse Context. It's great for truly global state like themes or user authentication, but can make components harder to test.",
        },
        {
          title: "Component Patterns",
          content:
            "Learn common patterns like render props, higher-order components (HOCs), and custom hooks for sharing logic between components.",
          tips: "Custom hooks are often the best way to share stateful logic. They're easier to understand and test than HOCs or render props.",
        },
        {
          title: "Performance Optimization",
          content:
            "Use React.memo for expensive components, useMemo for expensive calculations, and useCallback for stable function references.",
          tips: "Don't optimize prematurely. Profile your app first to identify actual performance bottlenecks before adding optimizations.",
        },
      ],
    },
    survey: [
      {
        question: "What is component composition?",
        options: [
          "Writing components in TypeScript",
          "Building complex UIs by combining simple components",
          "Using CSS to style components",
          "Testing components",
        ],
        correct: 1,
      },
      {
        question: "When should you use React Context?",
        options: [
          "For all component communication",
          "Only for styling",
          "For truly global state like themes or authentication",
          "Never, it's deprecated",
        ],
        correct: 2,
      },
      {
        question: "What's the best way to share stateful logic between components?",
        options: ["Higher-order components", "Render props", "Custom hooks", "Global variables"],
        correct: 2,
      },
    ],
  },
  {
    id: 3,
    title: "State Management",
    completed: false,
    content: {
      title: "Advanced State Management Techniques",
      description: "Master state management in React applications using various approaches and libraries.",
      learningObjectives: [
        "Local vs global state management",
        "useReducer for complex state logic",
        "State management libraries (Redux, Zustand)",
        "Server state management with React Query",
      ],
      steps: [
        {
          title: "Local vs Global State",
          content:
            "Keep state as local as possible. Only lift state up when multiple components need to share it. Global state should be reserved for truly global data.",
          tips: "Ask yourself: 'Does this state need to be shared?' If not, keep it local to the component that uses it.",
        },
        {
          title: "useReducer Hook",
          content:
            "useReducer is great for complex state logic with multiple sub-values or when the next state depends on the previous one. It's like useState but more powerful.",
          tips: "Use useReducer when you have complex state transitions or when useState becomes unwieldy with multiple related state variables.",
        },
        {
          title: "Redux and Alternatives",
          content:
            "Redux provides predictable state management with a single store and pure reducer functions. Modern alternatives like Zustand offer simpler APIs for smaller applications.",
          tips: "Consider the complexity of your app before choosing a state management library. Many apps don't need Redux - React's built-in state is often sufficient.",
        },
        {
          title: "Server State Management",
          content:
            "Server state is different from client state. Libraries like React Query handle caching, synchronization, and background updates automatically.",
          tips: "Don't store server data in global client state. Use specialized libraries that handle caching, invalidation, and synchronization.",
        },
      ],
    },
    survey: [
      {
        question: "When should you use useReducer instead of useState?",
        options: [
          "Always, it's better than useState",
          "For complex state logic with multiple sub-values",
          "Only for global state",
          "Never, useState is sufficient",
        ],
        correct: 1,
      },
      {
        question: "What's the main benefit of Redux?",
        options: [
          "It's faster than React state",
          "Predictable state management with pure functions",
          "It's required for all React apps",
          "It handles server requests",
        ],
        correct: 1,
      },
      {
        question: "How should you handle server data in React?",
        options: [
          "Store it in Redux",
          "Use useState for everything",
          "Use specialized libraries like React Query",
          "Store it in localStorage",
        ],
        correct: 2,
      },
    ],
  },
  {
    id: 4,
    title: "Next.js App Router",
    completed: false,
    content: {
      title: "Building Full-Stack Apps with Next.js",
      description:
        "Learn Next.js App Router for building modern, full-stack React applications with server-side rendering.",
      learningObjectives: [
        "App Router vs Pages Router",
        "Server and Client Components",
        "File-based routing and layouts",
        "Data fetching strategies",
      ],
      steps: [
        {
          title: "App Router Introduction",
          content:
            "Next.js App Router uses the app directory for routing. It supports React Server Components by default and provides better developer experience with layouts and loading states.",
          tips: "App Router is the future of Next.js. Start new projects with App Router unless you have specific requirements for Pages Router.",
        },
        {
          title: "Server vs Client Components",
          content:
            "Server Components render on the server and can directly access databases. Client Components run in the browser and can use hooks and event handlers.",
          tips: "Use Server Components by default. Only add 'use client' when you need interactivity, browser APIs, or React hooks.",
        },
        {
          title: "Routing and Layouts",
          content:
            "Create routes by adding folders with page.tsx files. Use layout.tsx for shared UI that persists across routes. Nested layouts provide powerful composition.",
          tips: "Layouts are a powerful feature for sharing UI. Use them for navigation, sidebars, and other persistent elements.",
        },
        {
          title: "Data Fetching",
          content:
            "Server Components can fetch data directly using async/await. Use loading.tsx for loading states and error.tsx for error boundaries.",
          tips: "Fetch data as close to where it's used as possible. This improves performance and makes components more maintainable.",
        },
      ],
    },
    survey: [
      {
        question: "What's the main difference between Server and Client Components?",
        options: [
          "Server Components are faster",
          "Server Components render on server, Client Components in browser",
          "Client Components are newer",
          "There's no difference",
        ],
        correct: 1,
      },
      {
        question: "When should you use 'use client' directive?",
        options: [
          "In every component",
          "Only when you need interactivity or browser APIs",
          "Never, it's deprecated",
          "Only in production",
        ],
        correct: 1,
      },
      {
        question: "How do you create a route in App Router?",
        options: [
          "Create a .js file in pages directory",
          "Add a folder with page.tsx file",
          "Use a routing library",
          "Configure routes in next.config.js",
        ],
        correct: 1,
      },
    ],
  },
  {
    id: 5,
    title: "API Integration",
    completed: false,
    content: {
      title: "Connecting to APIs and External Services",
      description: "Learn how to integrate with REST APIs, GraphQL, and external services in React applications.",
      learningObjectives: [
        "Fetching data with fetch API and axios",
        "Error handling and loading states",
        "API routes in Next.js",
        "Authentication and protected routes",
      ],
      steps: [
        {
          title: "Making API Requests",
          content:
            "Use the native fetch API or libraries like axios to make HTTP requests. Handle different response types and status codes appropriately.",
          tips: "Always handle errors when making API requests. Network requests can fail for many reasons beyond your control.",
        },
        {
          title: "Loading and Error States",
          content:
            "Provide feedback to users during API requests. Show loading spinners during requests and meaningful error messages when requests fail.",
          tips: "Good UX includes proper loading states. Users should always know when something is happening in your app.",
        },
        {
          title: "Next.js API Routes",
          content:
            "Create backend endpoints using Next.js API routes. These run on the server and can handle database operations, authentication, and external API calls.",
          tips: "API routes are great for creating backend functionality without a separate server. They can handle any server-side logic you need.",
        },
        {
          title: "Authentication Flow",
          content:
            "Implement user authentication with JWT tokens or session-based auth. Protect routes and API endpoints based on user permissions.",
          tips: "Never store sensitive data in localStorage. Use httpOnly cookies for tokens when possible, or secure storage solutions.",
        },
      ],
    },
    survey: [
      {
        question: "What should you always do when making API requests?",
        options: [
          "Use axios instead of fetch",
          "Handle errors and loading states",
          "Make requests in useEffect",
          "Cache all responses",
        ],
        correct: 1,
      },
      {
        question: "What are Next.js API routes used for?",
        options: ["Client-side routing", "Creating backend endpoints", "Styling components", "Managing state"],
        correct: 1,
      },
      {
        question: "Where should you NOT store authentication tokens?",
        options: ["httpOnly cookies", "Secure storage", "localStorage for sensitive tokens", "Server-side sessions"],
        correct: 2,
      },
    ],
  },
  {
    id: 6,
    title: "Full-Stack Development",
    completed: false,
    content: {
      title: "Building Complete Applications",
      description:
        "Put it all together to build full-stack applications with database integration, deployment, and best practices.",
      learningObjectives: [
        "Database integration with Prisma/MongoDB",
        "File uploads and media handling",
        "Deployment strategies",
        "Performance optimization and SEO",
      ],
      steps: [
        {
          title: "Database Integration",
          content:
            "Use ORMs like Prisma for type-safe database operations. Design your database schema carefully and use migrations for schema changes.",
          tips: "Start with a simple schema and evolve it as your application grows. Premature optimization of database design can lead to complexity.",
        },
        {
          title: "File Handling",
          content:
            "Handle file uploads securely using services like Cloudinary or AWS S3. Validate file types and sizes on both client and server.",
          tips: "Never trust client-side validation for security. Always validate and sanitize uploads on the server side.",
        },
        {
          title: "Deployment Best Practices",
          content:
            "Deploy to platforms like Vercel, Netlify, or AWS. Use environment variables for configuration and implement proper CI/CD pipelines.",
          tips: "Test your deployment process early and often. Automate deployments to reduce human error and speed up releases.",
        },
        {
          title: "Performance and SEO",
          content:
            "Optimize images, implement code splitting, use proper meta tags, and ensure good Core Web Vitals scores for better search rankings.",
          tips: "Performance is a feature. Users expect fast-loading applications, and search engines reward them with better rankings.",
        },
      ],
    },
    survey: [
      {
        question: "What's the benefit of using an ORM like Prisma?",
        options: [
          "It's faster than raw SQL",
          "Type-safe database operations",
          "It's required for Next.js",
          "It handles authentication",
        ],
        correct: 1,
      },
      {
        question: "Where should you validate file uploads?",
        options: ["Only on the client", "Only on the server", "Both client and server", "Validation isn't necessary"],
        correct: 2,
      },
      {
        question: "Why is performance important for web applications?",
        options: [
          "It only matters for mobile",
          "Users expect fast apps and search engines reward them",
          "It's not important anymore",
          "Only for e-commerce sites",
        ],
        correct: 1,
      },
    ],
  },
]

export default function ReactNextjsContent() {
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
          <h1 className="text-4xl font-bold mb-4">React & Next.js Bootcamp</h1>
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
                  <Zap className="h-5 w-5 mr-2" />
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
                  React Cheat Sheet
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start bg-transparent btn-hover">
                  <Download className="h-4 w-4 mr-2" />
                  Next.js Guide
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start bg-transparent btn-hover">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  React Documentation
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start bg-transparent btn-hover">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Next.js Documentation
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
