"use client"

import { useChat } from "@ai-sdk/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Bot, Send, User, RotateCcw } from "lucide-react"
import { useRef, useEffect } from "react"

const suggestions = [
  "What is the FUOYE cut-off mark for Computer Science?",
  "How do I get accommodation near FUOYE?",
  "What documents do I need for FUOYE clearance?",
  "What is student life like in Oye-Ekiti?",
  "How do I register courses at FUOYE?",
  "What courses does Tobix Tech offer?",
]

export default function FuoyeAIPage() {
  const { messages, input, handleInputChange, handleSubmit, isLoading, setMessages } = useChat({
    api: "/api/fuoye-ai",
    initialMessages: [
      {
        id: "welcome",
        role: "assistant",
        content:
          "Hello! I am your FUOYE AI assistant. I can answer questions about Federal University Oye-Ekiti — admission, cut-off marks, campus life, accommodation, and more. What would you like to know?",
      },
    ],
  })

  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const handleSuggestion = (text: string) => {
    const syntheticEvent = { target: { value: text } } as React.ChangeEvent<HTMLInputElement>
    handleInputChange(syntheticEvent)
  }

  return (
    <main className="min-h-screen bg-white dark:bg-slate-950 flex flex-col">
      {/* Header */}
      <section className="py-10 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-cyan-950 via-slate-900 to-teal-950">
        <div className="max-w-3xl mx-auto text-center space-y-4">
          <Badge className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">Powered by Groq</Badge>
          <h1 className="text-3xl sm:text-4xl font-bold text-white">Ask FUOYE AI</h1>
          <p className="text-slate-400 max-w-md mx-auto text-sm">
            Ask anything about FUOYE — admission, accommodation, campus life, courses, or Tobix Tech.
          </p>
        </div>
      </section>

      {/* Chat */}
      <div className="flex-1 flex flex-col max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 gap-6">
        {/* Messages */}
        <div className="flex-1 space-y-4 min-h-[300px]">
          {messages.map((m) => (
            <div key={m.id} className={`flex gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              {m.role === "assistant" && (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-teal-500 flex items-center justify-center flex-shrink-0 mt-1">
                  <Bot className="h-4 w-4 text-white" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "bg-cyan-600 text-white rounded-tr-none"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-none"
                }`}
              >
                {m.content}
              </div>
              {m.role === "user" && (
                <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center flex-shrink-0 mt-1">
                  <User className="h-4 w-4 text-slate-600 dark:text-slate-300" />
                </div>
              )}
            </div>
          ))}
          {isLoading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-teal-500 flex items-center justify-center flex-shrink-0">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <div className="bg-slate-100 dark:bg-slate-800 rounded-2xl rounded-tl-none px-4 py-3">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Suggestions (only before first user message) */}
        {messages.length <= 1 && (
          <div className="space-y-3">
            <p className="text-slate-400 dark:text-slate-500 text-xs">Try asking:</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => handleSuggestion(s)}
                  className="text-xs bg-slate-100 dark:bg-slate-800 hover:bg-cyan-50 dark:hover:bg-cyan-900/30 text-slate-600 dark:text-slate-300 hover:text-cyan-700 dark:hover:text-cyan-400 border border-slate-200 dark:border-slate-700 hover:border-cyan-300 dark:hover:border-cyan-600 rounded-full px-3 py-1.5 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <form onSubmit={handleSubmit} className="flex gap-3 items-end">
          <div className="flex-1">
            <Input
              value={input}
              onChange={handleInputChange}
              placeholder="Ask anything about FUOYE..."
              className="bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-600 focus-visible:ring-cyan-500"
            />
          </div>
          <Button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-600 hover:to-teal-600 text-white border-0 px-4"
          >
            <Send className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() =>
              setMessages([
                {
                  id: "welcome",
                  role: "assistant",
                  content:
                    "Hello! I am your FUOYE AI assistant. I can answer questions about Federal University Oye-Ekiti — admission, cut-off marks, campus life, accommodation, and more. What would you like to know?",
                },
              ])
            }
            className="border-slate-300 dark:border-slate-600 text-slate-500 hover:text-slate-700 dark:hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </main>
  )
}
