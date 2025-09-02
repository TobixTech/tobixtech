"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Bot, User, Send, MessageCircle, X, Minimize2, Maximize2 } from "lucide-react"

interface Message {
  id: string
  content: string
  role: "user" | "assistant"
  timestamp: Date
}

interface CourseAIAssistantProps {
  courseTitle: string
  courseContent?: string
}

export function CourseAIAssistant({ courseTitle, courseContent }: CourseAIAssistantProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      content: `Hi! I'm your AI assistant for the ${courseTitle} course. I can help you understand concepts, answer questions about the course material, and provide additional insights. What would you like to know?`,
      role: "assistant",
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      content: input.trim(),
      role: "user",
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setIsLoading(true)

    try {
      await new Promise((resolve) => setTimeout(resolve, 1000))

      const aiResponse = generateCourseSpecificResponse(input.trim(), courseTitle, courseContent)

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: aiResponse,
        role: "assistant",
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, assistantMessage])
    } catch (error) {
      console.error("Error:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const generateCourseSpecificResponse = (userInput: string, courseTitle: string, courseContent?: string): string => {
    const input = userInput.toLowerCase()

    if (courseTitle.includes("Google Ads")) {
      if (input.includes("keyword") || input.includes("research")) {
        return "Great question about keyword research! Here's what you need to know:\n\n• **Keyword Match Types**: Exact, phrase, and broad match each serve different purposes\n• **Search Volume vs Competition**: Balance high volume with manageable competition\n• **Long-tail Keywords**: Often convert better than broad terms\n• **Negative Keywords**: Essential for preventing irrelevant clicks\n\nIn this course, we cover advanced keyword strategies in Module 3. Would you like me to explain any specific match type?"
      }

      if (input.includes("quality score") || input.includes("optimization")) {
        return "Quality Score is crucial for Google Ads success! It's determined by:\n\n• **Ad Relevance**: How closely your ad matches the search intent\n• **Expected CTR**: Based on historical performance\n• **Landing Page Experience**: Page load speed, relevance, and user experience\n\nTo improve Quality Score:\n✓ Use keywords in your ad headlines\n✓ Create tightly themed ad groups\n✓ Optimize landing pages for relevance\n✓ Test different ad variations\n\nThis is covered in detail in Module 4 of our course!"
      }
    }

    if (courseTitle.includes("Facebook") || courseTitle.includes("Meta")) {
      if (input.includes("audience") || input.includes("targeting")) {
        return "Facebook's targeting capabilities are incredibly powerful! Here are the main types:\n\n• **Core Audiences**: Demographics, interests, behaviors\n• **Custom Audiences**: Your existing customers/website visitors\n• **Lookalike Audiences**: People similar to your best customers\n\nBest practices:\n✓ Start broad, then narrow based on performance\n✓ Use Facebook Pixel for better tracking\n✓ Test different audience combinations\n✓ Exclude converted customers when appropriate\n\nWe dive deep into audience strategy in Module 2!"
      }

      if (input.includes("creative") || input.includes("ad design")) {
        return "Creative is king on Facebook! Here's what works:\n\n• **Visual Hierarchy**: Clear focal point and easy-to-read text\n• **Mobile-First**: 90% of users are on mobile\n• **Video Content**: Gets 6x more engagement than static images\n• **User-Generated Content**: Builds trust and authenticity\n\nCreative best practices:\n✓ Use bright, contrasting colors\n✓ Include faces when possible\n✓ Keep text overlay under 20%\n✓ Test multiple variations\n\nModule 3 covers creative strategy extensively!"
      }
    }

    if (courseTitle.includes("Web Development")) {
      if (input.includes("html") || input.includes("css")) {
        return "HTML and CSS are the foundation of web development! Here's a quick overview:\n\n**HTML (Structure):**\n• Semantic elements (header, nav, main, footer)\n• Forms and input validation\n• Accessibility best practices\n\n**CSS (Styling):**\n• Flexbox and Grid for layouts\n• Responsive design with media queries\n• CSS animations and transitions\n\nKey concepts we cover:\n✓ Mobile-first responsive design\n✓ CSS Grid vs Flexbox usage\n✓ Modern CSS features\n✓ Performance optimization\n\nWhich specific topic would you like to explore further?"
      }

      if (input.includes("javascript") || input.includes("js")) {
        return "JavaScript brings interactivity to your websites! Here's what we cover:\n\n**Core Concepts:**\n• Variables, functions, and scope\n• DOM manipulation and events\n• Asynchronous programming (Promises, async/await)\n• ES6+ features (arrow functions, destructuring, modules)\n\n**Practical Applications:**\n✓ Form validation and submission\n✓ Dynamic content updates\n✓ API integration\n✓ Local storage management\n\nIn our course, you'll build real projects like a todo app, weather dashboard, and interactive portfolio. What specific JavaScript concept interests you most?"
      }
    }

    if (courseTitle.includes("React") || courseTitle.includes("Next.js")) {
      if (input.includes("component") || input.includes("jsx")) {
        return "Components are the building blocks of React! Here's what you need to know:\n\n**Component Types:**\n• Functional components (modern approach)\n• Class components (legacy, but still used)\n• Custom hooks for reusable logic\n\n**Best Practices:**\n✓ Keep components small and focused\n✓ Use props for data passing\n✓ Implement proper state management\n✓ Follow naming conventions\n\n**JSX Tips:**\n• Use className instead of class\n• Self-closing tags for empty elements\n• Wrap multiple elements in fragments\n\nWe build progressively complex components throughout the course. Which aspect would you like to dive deeper into?"
      }

      if (input.includes("state") || input.includes("hook")) {
        return "State management is crucial in React! Here's a breakdown:\n\n**Built-in Hooks:**\n• useState: For component state\n• useEffect: For side effects\n• useContext: For global state\n• useReducer: For complex state logic\n\n**State Best Practices:**\n✓ Keep state as local as possible\n✓ Use immutable updates\n✓ Consider state structure carefully\n✓ Lift state up when needed\n\n**Next.js Additions:**\n• Server state vs client state\n• Static generation and SSR\n• API routes for backend logic\n\nOur course includes hands-on projects to master these concepts!"
      }
    }

    // Generic course-related responses
    if (input.includes("help") || input.includes("stuck")) {
      return `I'm here to help with ${courseTitle}! Here are some ways I can assist:\n\n• Explain complex concepts in simple terms\n• Provide additional examples and use cases\n• Help troubleshoot common issues\n• Suggest practice exercises\n• Connect topics to real-world applications\n\nWhat specific topic or concept would you like help with?`
    }

    if (input.includes("practice") || input.includes("exercise")) {
      return `Great initiative! Here are some practice suggestions for ${courseTitle}:\n\n• Review the module exercises and try variations\n• Build a small project applying the concepts\n• Join our community discussions\n• Take the module quizzes multiple times\n• Teach the concept to someone else\n\nPractice makes perfect! Which specific skill would you like to practice more?`
    }

    return `That's an interesting question about ${courseTitle}! While I'd love to provide a detailed answer, I might need a bit more context. Could you:\n\n• Be more specific about the topic you're asking about\n• Let me know which module or section you're referring to\n• Share what you've already tried or understood\n\nThis will help me give you the most relevant and helpful response!`
  }

  if (!isOpen) {
    return (
      <div className="fixed bottom-6 right-6 z-50">
        <Button
          onClick={() => setIsOpen(true)}
          size="lg"
          className="rounded-full shadow-lg hover:shadow-xl transition-shadow"
        >
          <MessageCircle className="h-5 w-5 mr-2" />
          Ask AI about this course
        </Button>
      </div>
    )
  }

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <Card className={`w-96 shadow-xl transition-all duration-300 ${isMinimized ? "h-16" : "h-[500px]"}`}>
        <CardHeader className="border-b p-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-2 text-sm">
              <Bot className="h-4 w-4 text-primary" />
              <span>Course AI Assistant</span>
              <Badge variant="secondary" className="text-xs">
                Online
              </Badge>
            </CardTitle>
            <div className="flex items-center space-x-1">
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setIsMinimized(!isMinimized)}>
                {isMinimized ? <Maximize2 className="h-3 w-3" /> : <Minimize2 className="h-3 w-3" />}
              </Button>
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setIsOpen(false)}>
                <X className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </CardHeader>

        {!isMinimized && (
          <>
            <CardContent className="p-0 flex-1">
              <ScrollArea className="h-[350px] p-4">
                <div className="space-y-4">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex items-start space-x-2 ${
                        message.role === "user" ? "flex-row-reverse space-x-reverse" : ""
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                          message.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
                        }`}
                      >
                        {message.role === "user" ? <User className="h-3 w-3" /> : <Bot className="h-3 w-3" />}
                      </div>
                      <div className={`flex-1 max-w-[85%] ${message.role === "user" ? "text-right" : ""}`}>
                        <div
                          className={`rounded-lg p-2 text-xs ${
                            message.role === "user" ? "bg-primary text-primary-foreground ml-auto" : "bg-muted"
                          }`}
                        >
                          <div className="whitespace-pre-wrap">{message.content}</div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {isLoading && (
                    <div className="flex items-start space-x-2">
                      <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center">
                        <Bot className="h-3 w-3" />
                      </div>
                      <div className="bg-muted rounded-lg p-2">
                        <div className="flex space-x-1">
                          <div className="w-1 h-1 bg-muted-foreground rounded-full animate-bounce"></div>
                          <div
                            className="w-1 h-1 bg-muted-foreground rounded-full animate-bounce"
                            style={{ animationDelay: "0.1s" }}
                          ></div>
                          <div
                            className="w-1 h-1 bg-muted-foreground rounded-full animate-bounce"
                            style={{ animationDelay: "0.2s" }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>

            <div className="border-t p-3">
              <form onSubmit={handleSubmit} className="flex space-x-2">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about this course..."
                  disabled={isLoading}
                  className="flex-1 text-xs"
                  size="sm"
                />
                <Button type="submit" disabled={isLoading || !input.trim()} size="sm">
                  <Send className="h-3 w-3" />
                </Button>
              </form>
            </div>
          </>
        )}
      </Card>
    </div>
  )
}
