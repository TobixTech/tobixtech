"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, Play, Download, ExternalLink, ArrowRight, ArrowLeft, Mail, Award } from "lucide-react"
import { ModuleSurvey } from "@/components/module-survey"
import { CertificateGenerator } from "@/components/certificate-generator"

const modules = [
  {
    id: 1,
    title: "React Fundamentals",
    completed: false,
    content: {
      title: "Getting Started with React",
      description: "Learn the core concepts of React including components, JSX, and the virtual DOM.",
      learningObjectives: [
        "Understanding React components and JSX",
        "Props and state management",
        "Event handling in React",
        "Component lifecycle methods",
      ],
      steps: [
        {
          title: "Step 1: Setting Up React",
          content: "Create a new React application using Create React App or Vite for a modern development experience.",
          tips: "Vite is faster than Create React App and provides a better development experience with hot module replacement.",
        },
        {
          title: "Step 2: Creating Components",
          content: "Learn to create functional and class components, understanding when to use each approach.",
          tips: "Functional components with hooks are the modern standard. Use them unless you have a specific need for class components.",
        },
        {
          title: "Step 3: Managing State",
          content: "Use useState hook to manage component state and understand how state updates trigger re-renders.",
          tips: "Always use the functional update pattern when the new state depends on the previous state.",
        },
        {
          title: "Step 4: Handling Events",
          content: "Learn to handle user interactions like clicks, form submissions, and input changes.",
          tips: "Use arrow functions or bind methods to maintain the correct 'this' context in event handlers.",
        },
      ],
    },
    survey: [
      {
        question: "What is JSX?",
        options: [
          "A JavaScript library",
          "A syntax extension for JavaScript",
          "A CSS framework",
          "A database query language",
        ],
        correct: 1,
      },
      {
        question: "Which hook is used for managing state in functional components?",
        options: ["useEffect", "useState", "useContext", "useReducer"],
        correct: 1,
      },
      {
        question: "Why should you prefer functional components over class components today?",
        options: [
          "They render faster in every case",
          "They are the modern standard and support hooks",
          "They are required by Next.js",
          "They don't need to be imported",
        ],
        correct: 1,
      },
    ],
  },
  {
    id: 2,
    title: "Next.js Basics",
    completed: false,
    content: {
      title: "Introduction to Next.js",
      description: "Discover the power of Next.js for building production-ready React applications.",
      learningObjectives: [
        "File-based routing system",
        "Server-side rendering (SSR)",
        "Static site generation (SSG)",
        "API routes and middleware",
      ],
      steps: [
        {
          title: "Step 1: Next.js Project Setup",
          content: "Create a new Next.js project and understand the folder structure and conventions.",
          tips: "Use the App Router (app directory) for new projects as it's the future of Next.js routing.",
        },
        {
          title: "Step 2: File-based Routing",
          content: "Learn how Next.js automatically creates routes based on your file structure.",
          tips: "Use square brackets for dynamic routes like [id].js for dynamic pages.",
        },
        {
          title: "Step 3: Data Fetching",
          content:
            "Understand different data fetching methods: getStaticProps, getServerSideProps, and client-side fetching.",
          tips: "Use getStaticProps for static content and getServerSideProps when you need real-time data.",
        },
        {
          title: "Step 4: API Routes",
          content: "Create backend API endpoints within your Next.js application.",
          tips: "API routes are perfect for handling form submissions and creating simple backend functionality.",
        },
      ],
    },
    survey: [
      {
        question: "What is the main advantage of Next.js over plain React?",
        options: [
          "Better styling options",
          "Server-side rendering and static generation",
          "More component libraries",
          "Easier state management",
        ],
        correct: 1,
      },
      {
        question: "How do you create a dynamic route in Next.js?",
        options: [
          "Using query parameters",
          "Using square brackets in filename",
          "Using curly braces in filename",
          "Using a special routing function",
        ],
        correct: 1,
      },
      {
        question: "In the Next.js App Router, where do you build backend API endpoints?",
        options: [
          "Inside pages/api/*",
          "In app/*/route.ts files (Route Handlers)",
          "Only in a separate Express server",
          "Inside getServerSideProps",
        ],
        correct: 1,
      },
    ],
  },
  {
    id: 3,
    title: "Advanced Patterns",
    completed: false,
    content: {
      title: "Advanced React and Next.js Patterns",
      description: "Master advanced concepts like custom hooks, context API, and performance optimization.",
      learningObjectives: [
        "Custom hooks and reusable logic",
        "Context API for state management",
        "Performance optimization techniques",
        "Testing React components",
      ],
      steps: [
        {
          title: "Step 1: Custom Hooks",
          content: "Create reusable logic with custom hooks to share stateful logic between components.",
          tips: "Custom hooks should start with 'use' and can call other hooks inside them.",
        },
        {
          title: "Step 2: Context API",
          content: "Use React Context to share state across multiple components without prop drilling.",
          tips: "Don't overuse Context - it's best for truly global state like user authentication or theme.",
        },
        {
          title: "Step 3: Performance Optimization",
          content: "Learn about React.memo, useMemo, and useCallback to optimize component performance.",
          tips: "Only optimize when you have actual performance problems - premature optimization can hurt readability.",
        },
        {
          title: "Step 4: Testing Components",
          content: "Write unit and integration tests for your React components using Jest and React Testing Library.",
          tips: "Test behavior, not implementation details. Focus on what the user sees and does.",
        },
      ],
    },
    survey: [
      {
        question: "What is the purpose of React.memo?",
        options: [
          "To memorize component state",
          "To prevent unnecessary re-renders",
          "To cache API responses",
          "To store component data",
        ],
        correct: 1,
      },
      {
        question: "When should you use the Context API?",
        options: [
          "For all component communication",
          "For truly global state like authentication",
          "For local component state",
          "For API data fetching",
        ],
        correct: 1,
      },
      {
        question: "What must a custom React hook's name start with?",
        options: [
          "hook",
          "react",
          "use",
          "with",
        ],
        correct: 2,
      },
    ],
  },
]

const certificateData = {
  studentName: "Alex Johnson",
  courseName: "React Next.js Bootcamp",
  completionDate: new Date().toLocaleDateString(),
  certificateId: `CERT-RN-${Date.now()}`,
  instructorName: "Tobix Technology",
  courseHours: 20,
  grade: "A+",
}

export default function ReactNextjsContent() {
  const [currentModule, setCurrentModule] = useState(1)
  const [completedModules, setCompletedModules] = useState<number[]>([])
  const [showSurvey, setShowSurvey] = useState(false)
  const [surveyCompleted, setSurveyCompleted] = useState<number[]>([])
  const [showCertificate, setShowCertificate] = useState(false)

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
      } else {
        setShowCertificate(true)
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

  if (showCertificate) {
    return (
      <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24 text-foreground">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <Badge className="mb-4 bg-green-500">Course Completed!</Badge>
            <h1 className="text-4xl font-bold mb-4 text-foreground">Congratulations!</h1>
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-6 text-muted-foreground">
              You have successfully completed the React Next.js Bootcamp.
            </p>
          </div>
          <CertificateGenerator />
          <div className="text-center mt-8">
            <Button
              onClick={() => setShowCertificate(false)}
              variant="outline"
              className="bg-transparent text-foreground"
            >
              Back to Course
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (showSurvey && currentModuleData) {
    return (
      <ModuleSurvey module={currentModuleData} onComplete={handleSurveyComplete} onBack={() => setShowSurvey(false)} />
    )
  }

  return (
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24 text-foreground">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <Badge className="mb-4 bg-green-500 animate-pulse">Access Granted</Badge>
          <h1 className="text-4xl font-bold mb-4 text-foreground">React Next.js Bootcamp</h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-6 text-muted-foreground">
            Complete Tutorial & Resources
          </p>

          <div className="max-w-md mx-auto mb-6">
            <div className="flex justify-between text-sm mb-2 text-muted-foreground">
              <span>Course Progress</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="flex items-center text-foreground">
                  <Play className="h-5 w-5 mr-2 text-cyan-500" />
                  Module {currentModule}: {currentModuleData?.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6 text-foreground">
                <div>
                  <h3 className="text-lg font-semibold mb-2 text-foreground">{currentModuleData?.content.title}</h3>
                  <p className="text-gray-600 dark:text-gray-300 mb-4 text-muted-foreground">
                    {currentModuleData?.content.description}
                  </p>
                </div>

                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg text-foreground">
                  <h4 className="font-semibold mb-2 text-foreground">What You'll Learn:</h4>
                  <ul className="space-y-1 text-sm text-foreground">
                    {currentModuleData?.content.learningObjectives.map((objective, index) => (
                      <li key={index} className="flex items-center text-foreground">
                        <CheckCircle className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                        {objective}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-6 text-foreground">
                  {currentModuleData?.content.steps.map((step, index) => (
                    <div key={index} className="border-l-4 border-cyan-500 pl-4 text-foreground">
                      <h4 className="font-semibold mb-2 text-foreground">{step.title}</h4>
                      <p className="text-gray-600 dark:text-gray-300 mb-3 text-muted-foreground">{step.content}</p>
                      {step.tips && (
                        <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-lg text-foreground">
                          <h5 className="font-semibold text-yellow-800 dark:text-yellow-200 mb-1 text-foreground">
                            💡 Pro Tip:
                          </h5>
                          <p className="text-yellow-700 dark:text-yellow-300 text-sm text-foreground">{step.tips}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex justify-between pt-6 border-t text-foreground">
                  <Button
                    variant="outline"
                    onClick={handlePreviousModule}
                    disabled={currentModule === 1}
                    className="btn-hover bg-transparent text-foreground"
                  >
                    <ArrowLeft className="h-4 w-4 mr-2 text-cyan-500" />
                    Previous Module
                  </Button>

                  <Button
                    onClick={handleNextModule}
                    disabled={currentModule === modules.length && completedModules.includes(currentModule)}
                    className="btn-primary btn-hover text-foreground"
                  >
                    {currentModule === modules.length ? "Complete Course" : "Next Module"}
                    <ArrowRight className="h-4 w-4 ml-2 text-cyan-500" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6 text-foreground">
            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="text-foreground">Course Progress</CardTitle>
              </CardHeader>
              <CardContent className="text-foreground">
                <div className="space-y-3 text-foreground">
                  {modules.map((module) => (
                    <div key={module.id} className="flex items-center justify-between text-foreground">
                      <button
                        onClick={() => {
                          setCurrentModule(module.id)
                          setShowSurvey(false)
                        }}
                        className={`text-sm text-left hover:text-cyan-500 transition-colors ${
                          currentModule === module.id ? "text-cyan-500 font-medium" : "text-foreground"
                        }`}
                      >
                        Module {module.id}: {module.title}
                      </button>
                      {completedModules.includes(module.id) ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : currentModule === module.id ? (
                        <div className="w-4 h-4 border-2 border-cyan-500 rounded-full animate-pulse" />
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
                <CardTitle className="text-foreground">Resources</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-foreground">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start bg-transparent btn-hover text-foreground"
                >
                  <Download className="h-4 w-4 mr-2 text-cyan-500" />
                  React Cheat Sheet
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start bg-transparent btn-hover text-foreground"
                >
                  <Download className="h-4 w-4 mr-2 text-cyan-500" />
                  Next.js Guide
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start bg-transparent btn-hover text-foreground"
                >
                  <ExternalLink className="h-4 w-4 mr-2 text-cyan-500" />
                  React Documentation
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start bg-transparent btn-hover text-foreground"
                >
                  <ExternalLink className="h-4 w-4 mr-2 text-cyan-500" />
                  Next.js Documentation
                </Button>
              </CardContent>
            </Card>

            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="text-foreground">Need Help?</CardTitle>
              </CardHeader>
              <CardContent className="text-foreground">
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3 text-muted-foreground">
                  Have questions about this course?
                </p>
                <Button size="sm" className="w-full btn-hover text-foreground">
                  <Mail className="h-4 w-4 mr-2 text-cyan-500" />
                  Contact Support
                </Button>
              </CardContent>
            </Card>

            {completedModules.length === modules.length && (
              <Card className="card-hover border-green-200 dark:border-green-800 text-foreground">
                <CardHeader>
                  <CardTitle className="text-green-600 dark:text-green-400 text-foreground">
                    Course Completed!
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-foreground">
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-3 text-muted-foreground">
                    Congratulations! You've completed all modules.
                  </p>
                  <Button
                    onClick={() => setShowCertificate(true)}
                    size="sm"
                    className="w-full btn-hover text-foreground"
                  >
                    <Award className="h-4 w-4 mr-2 text-cyan-500" />
                    Get Certificate
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
