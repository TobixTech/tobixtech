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
    title: "HTML Fundamentals",
    completed: false,
    content: {
      title: "Introduction to HTML",
      description: "Learn the building blocks of web development with HTML (HyperText Markup Language).",
      learningObjectives: [
        "Understanding HTML structure and syntax",
        "Creating semantic HTML documents",
        "Working with forms and inputs",
        "HTML5 semantic elements",
      ],
      steps: [
        {
          title: "Step 1: HTML Document Structure",
          content: "Every HTML document starts with a DOCTYPE declaration and contains html, head, and body elements.",
          tips: "Always use semantic HTML elements to improve accessibility and SEO.",
        },
        {
          title: "Step 2: Text Content and Headings",
          content: "Use heading tags (h1-h6) to create a proper document outline and paragraph tags for text content.",
          tips: "Only use one h1 tag per page for better SEO practices.",
        },
        {
          title: "Step 3: Links and Navigation",
          content: "Create links using anchor tags and build navigation menus for better user experience.",
          tips: "Use descriptive link text instead of 'click here' for better accessibility.",
        },
        {
          title: "Step 4: Forms and User Input",
          content: "Build interactive forms with various input types, labels, and validation attributes.",
          tips: "Always associate labels with form inputs for better accessibility.",
        },
      ],
    },
    survey: [
      {
        question: "What is the correct HTML5 DOCTYPE declaration?",
        options: ["<!DOCTYPE html>", "<!DOCTYPE HTML5>", "<DOCTYPE html>", "<!doctype html5>"],
        correct: 0,
      },
      {
        question: "Which HTML element is used for the largest heading?",
        options: ["<header>", "<h6>", "<h1>", "<heading>"],
        correct: 2,
      },
      {
        question: "Why should you always pair a <label> with a form <input>?",
        options: [
          "It makes the form look prettier",
          "It improves accessibility and screen reader support",
          "Browsers won't submit the form otherwise",
          "Labels make forms load faster",
        ],
        correct: 1,
      },
    ],
  },
  {
    id: 2,
    title: "CSS Styling",
    completed: false,
    content: {
      title: "Cascading Style Sheets",
      description: "Master CSS to style and layout your web pages with modern techniques.",
      learningObjectives: [
        "CSS selectors and specificity",
        "Box model and layout",
        "Flexbox and Grid systems",
        "Responsive design principles",
      ],
      steps: [
        {
          title: "Step 1: CSS Selectors",
          content: "Learn different types of selectors: element, class, ID, and attribute selectors.",
          tips: "Use classes for styling and IDs for JavaScript targeting.",
        },
        {
          title: "Step 2: Box Model",
          content: "Understand how margin, border, padding, and content work together in the CSS box model.",
          tips: "Use box-sizing: border-box to make sizing calculations easier.",
        },
        {
          title: "Step 3: Flexbox Layout",
          content: "Create flexible layouts with Flexbox for one-dimensional layouts.",
          tips: "Flexbox is perfect for navigation bars, card layouts, and centering content.",
        },
        {
          title: "Step 4: CSS Grid",
          content: "Build complex two-dimensional layouts with CSS Grid.",
          tips: "Use Grid for page layouts and Flexbox for component layouts.",
        },
      ],
    },
    survey: [
      {
        question: "Which CSS property is used to change the text color?",
        options: ["text-color", "font-color", "color", "text-style"],
        correct: 2,
      },
      {
        question: "What does the CSS box model consist of?",
        options: [
          "Content, padding, border, margin",
          "Content, border, margin",
          "Padding, border, margin",
          "Content, padding, margin",
        ],
        correct: 0,
      },
      {
        question: "Which CSS layout system is best suited for one-dimensional layouts like navigation bars?",
        options: [
          "CSS Grid",
          "Flexbox",
          "Float-based layout",
          "Absolute positioning",
        ],
        correct: 1,
      },
    ],
  },
  {
    id: 3,
    title: "JavaScript Basics",
    completed: false,
    content: {
      title: "Introduction to JavaScript",
      description: "Add interactivity to your web pages with JavaScript programming.",
      learningObjectives: ["Variables and data types", "Functions and scope", "DOM manipulation", "Event handling"],
      steps: [
        {
          title: "Step 1: Variables and Data Types",
          content: "Learn about let, const, and var declarations, and different data types in JavaScript.",
          tips: "Use const by default, let when you need to reassign, and avoid var in modern JavaScript.",
        },
        {
          title: "Step 2: Functions",
          content: "Create reusable code blocks with functions, including arrow functions and function expressions.",
          tips: "Arrow functions are great for short functions and maintaining 'this' context.",
        },
        {
          title: "Step 3: DOM Manipulation",
          content: "Select and modify HTML elements using JavaScript to create dynamic web pages.",
          tips: "Use querySelector and querySelectorAll for modern DOM selection.",
        },
        {
          title: "Step 4: Event Handling",
          content: "Respond to user interactions like clicks, form submissions, and keyboard input.",
          tips: "Use addEventListener instead of inline event handlers for better code organization.",
        },
      ],
    },
    survey: [
      {
        question: "Which keyword is used to declare a constant in JavaScript?",
        options: ["var", "let", "const", "constant"],
        correct: 2,
      },
      {
        question: "What method is used to select an element by its ID?",
        options: ["getElementById", "querySelector", "selectById", "getElement"],
        correct: 0,
      },
      {
        question: "Which is the recommended modern way to attach an event handler to a DOM element?",
        options: [
          "Inline onclick attribute in HTML",
          "element.addEventListener('click', handler)",
          "element.onclick = 'handler()'",
          "document.attach(event, element)",
        ],
        correct: 1,
      },
    ],
  },
]

const certificateData = {
  studentName: "Jane Smith",
  courseName: "Web Development Fundamentals",
  completionDate: new Date().toLocaleDateString(),
  certificateId: `CERT-WD-${Date.now()}`,
  instructorName: "Tobix Technology",
  courseHours: 15,
  grade: "A",
}

export default function WebDevelopmentContent() {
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
      <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <Badge className="mb-4 bg-green-500">Course Completed!</Badge>
            <h1 className="text-4xl font-bold mb-4 text-foreground">Congratulations!</h1>
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-6 text-foreground">
              You have successfully completed the Web Development Fundamentals course.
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
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <Badge className="mb-4 bg-green-500 animate-pulse">Access Granted</Badge>
          <h1 className="text-4xl font-bold mb-4 text-foreground">Web Development Fundamentals</h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-6 text-foreground">Complete Tutorial & Resources</p>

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
                  <Play className="h-5 w-5 mr-2" />
                  Module {currentModule}: {currentModuleData?.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold mb-2 text-foreground">{currentModuleData?.content.title}</h3>
                  <p className="text-gray-600 dark:text-gray-300 mb-4 text-foreground">
                    {currentModuleData?.content.description}
                  </p>
                </div>

                <div className="bg-cyan-50 dark:bg-cyan-900/20 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2 text-foreground">What You'll Learn:</h4>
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
                    <div key={index} className="border-l-4 border-cyan-500 pl-4">
                      <h4 className="font-semibold mb-2 text-foreground">{step.title}</h4>
                      <p className="text-gray-600 dark:text-gray-300 mb-3 text-foreground">{step.content}</p>
                      {step.tips && (
                        <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-lg">
                          <h5 className="font-semibold text-yellow-800 dark:text-yellow-200 mb-1 text-foreground">
                            💡 Pro Tip:
                          </h5>
                          <p className="text-yellow-700 dark:text-yellow-300 text-sm text-foreground">{step.tips}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex justify-between pt-6 border-t">
                  <Button
                    variant="outline"
                    onClick={handlePreviousModule}
                    disabled={currentModule === 1}
                    className="btn-hover bg-transparent text-foreground"
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Previous Module
                  </Button>

                  <Button
                    onClick={handleNextModule}
                    disabled={currentModule === modules.length && completedModules.includes(currentModule)}
                    className="btn-primary btn-hover text-foreground"
                  >
                    {currentModule === modules.length ? "Complete Course" : "Next Module"}
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="text-foreground">Course Progress</CardTitle>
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
                        className={`text-sm text-left hover:text-cyan-500 transition-colors ${
                          currentModule === module.id ? "text-cyan-500 font-medium" : ""
                        } text-foreground`}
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
              <CardContent className="space-y-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start bg-transparent btn-hover text-foreground"
                >
                  <Download className="h-4 w-4 mr-2" />
                  HTML Cheat Sheet
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start bg-transparent btn-hover text-foreground"
                >
                  <Download className="h-4 w-4 mr-2" />
                  CSS Reference Guide
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start bg-transparent btn-hover text-foreground"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  MDN Web Docs
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start bg-transparent btn-hover text-foreground"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  CodePen Examples
                </Button>
              </CardContent>
            </Card>

            <Card className="card-hover">
              <CardHeader>
                <CardTitle className="text-foreground">Need Help?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3 text-foreground">
                  Have questions about this course?
                </p>
                <Button size="sm" className="w-full btn-hover text-foreground">
                  <Mail className="h-4 w-4 mr-2" />
                  Contact Support
                </Button>
              </CardContent>
            </Card>

            {completedModules.length === modules.length && (
              <Card className="card-hover border-green-200 dark:border-green-800">
                <CardHeader>
                  <CardTitle className="text-green-600 dark:text-green-400 text-foreground">
                    Course Completed!
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-3 text-foreground">
                    Congratulations! You've completed all modules.
                  </p>
                  <Button
                    onClick={() => setShowCertificate(true)}
                    size="sm"
                    className="w-full btn-hover text-foreground"
                  >
                    <Award className="h-4 w-4 mr-2" />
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
