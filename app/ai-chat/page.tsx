"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Bot, User, Send, Sparkles, BookOpen, Code, Target, Lightbulb } from "lucide-react"

interface Message {
  id: string
  content: string
  role: "user" | "assistant"
  timestamp: Date
}

const quickPrompts = [
  {
    icon: BookOpen,
    title: "Course Recommendations",
    prompt: "What courses would you recommend for someone starting in digital marketing?",
  },
  {
    icon: Code,
    title: "Web Development Path",
    prompt: "What's the best learning path for becoming a full-stack developer?",
  },
  {
    icon: Target,
    title: "Google Ads Help",
    prompt: "How do I optimize my Google Ads campaigns for better ROI?",
  },
  {
    icon: Lightbulb,
    title: "Career Advice",
    prompt: "What skills are most in-demand for digital marketing professionals?",
  },
]

export default function AIChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      content:
        "Hello! I'm your AI learning assistant. I can help you with course recommendations, answer questions about digital marketing and web development, and guide you through your learning journey. How can I help you today?",
      role: "assistant",
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector("[data-radix-scroll-area-viewport]")
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
      }
    }
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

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
      // Simulate AI response with educational content
      await new Promise((resolve) => setTimeout(resolve, 1000))

      const aiResponse = generateAIResponse(input.trim())

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: aiResponse,
        role: "assistant",
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, assistantMessage])
    } catch (error) {
      console.error("Error:", error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: "I apologize, but I'm having trouble processing your request right now. Please try again later.",
        role: "assistant",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const generateAIResponse = (userInput: string): string => {
    const input = userInput.toLowerCase()

    if (input.includes("course") || input.includes("recommend")) {
      return "Based on your interests, I'd recommend starting with our foundational courses:\n\n• **Google Ads Mastery** - Perfect for learning paid advertising\n• **Web Development Fundamentals** - Great for technical skills\n• **Facebook Ads Pro** - Excellent for social media marketing\n\nEach course includes hands-on projects and AI-powered assistance. Would you like more details about any specific course?"
    }

    if (input.includes("google ads") || input.includes("ppc")) {
      return "Google Ads is a powerful platform! Here are key optimization strategies:\n\n• **Keyword Research**: Use tools like Google Keyword Planner\n• **Quality Score**: Focus on ad relevance and landing page experience\n• **Bid Strategies**: Start with manual CPC, then move to automated\n• **Ad Extensions**: Use sitelinks, callouts, and structured snippets\n• **Negative Keywords**: Regularly update to avoid irrelevant clicks\n\nOur Google Ads Mastery course covers all these topics in detail with practical exercises!"
    }

    if (input.includes("web development") || input.includes("coding")) {
      return "Great choice! Here's a recommended learning path for web development:\n\n**Frontend Path:**\n• HTML5 & CSS3 fundamentals\n• JavaScript ES6+ and DOM manipulation\n• React.js for modern UIs\n• Next.js for full-stack applications\n\n**Backend Path:**\n• Node.js and Express.js\n• Database design (SQL/NoSQL)\n• API development and authentication\n• Deployment and DevOps basics\n\nOur courses provide hands-on projects to build your portfolio!"
    }

    if (input.includes("career") || input.includes("job") || input.includes("skills")) {
      return "The most in-demand skills for 2024 include:\n\n**Digital Marketing:**\n• Google Ads & Facebook Ads management\n• SEO and content marketing\n• Analytics and data interpretation\n• Marketing automation\n\n**Web Development:**\n• React/Next.js development\n• Full-stack JavaScript\n• Cloud platforms (AWS, Vercel)\n• API development\n\n**Emerging Skills:**\n• AI integration in marketing\n• No-code/low-code platforms\n• Data analysis and visualization\n\nWhich area interests you most?"
    }

    return "That's a great question! I'm here to help you with:\n\n• Course recommendations and learning paths\n• Digital marketing strategies and best practices\n• Web development guidance and resources\n• Career advice and skill development\n• Technical questions about our courses\n\nCould you provide more specific details about what you'd like to learn? I'm here to guide you on your learning journey!"
  }

  const handleQuickPrompt = (prompt: string) => {
    setInput(prompt)
  }

  return (
    <div className="container max-w-4xl mx-auto py-8">
      <div className="space-y-6">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center space-x-2">
            <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
              <Bot className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-3xl font-bold">AI Learning Assistant</h1>
          </div>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Get personalized guidance, course recommendations, and instant answers to your learning questions.
          </p>
        </div>

        {/* Quick Prompts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quickPrompts.map((prompt, index) => (
            <Card
              key={index}
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => handleQuickPrompt(prompt.prompt)}
            >
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                    <prompt.icon className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-medium">{prompt.title}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-1">{prompt.prompt}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Chat Interface */}
        <Card className="h-[600px] flex flex-col">
          <CardHeader className="border-b">
            <CardTitle className="flex items-center space-x-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <span>Chat with AI</span>
              <Badge variant="secondary">Online</Badge>
            </CardTitle>
          </CardHeader>

          <CardContent className="flex-1 p-0">
            <ScrollArea className="h-full p-4" ref={scrollAreaRef}>
              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex items-start space-x-3 ${
                      message.role === "user" ? "flex-row-reverse space-x-reverse" : ""
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        message.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
                      }`}
                    >
                      {message.role === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                    </div>
                    <div className={`flex-1 max-w-[80%] ${message.role === "user" ? "text-right" : ""}`}>
                      <div
                        className={`rounded-lg p-3 ${
                          message.role === "user" ? "bg-primary text-primary-foreground ml-auto" : "bg-muted"
                        }`}
                      >
                        <div className="whitespace-pre-wrap text-sm">{message.content}</div>
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">{message.timestamp.toLocaleTimeString()}</div>
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="bg-muted rounded-lg p-3">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"></div>
                        <div
                          className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"
                          style={{ animationDelay: "0.1s" }}
                        ></div>
                        <div
                          className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"
                          style={{ animationDelay: "0.2s" }}
                        ></div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
          </CardContent>

          <div className="border-t p-4">
            <form onSubmit={handleSubmit} className="flex space-x-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask me anything about courses, skills, or learning paths..."
                disabled={isLoading}
                className="flex-1"
              />
              <Button type="submit" disabled={isLoading || !input.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </div>
  )
}
