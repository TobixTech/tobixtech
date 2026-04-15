"use client"

import { useRef, useEffect } from "react"
import { useChat } from "@ai-sdk/react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Send, Bot, User, Sparkles, Zap, Brain, Loader2, GraduationCap, Home } from "lucide-react"
import Link from "next/link"
import Image from "next/image"

const IKEH_IMAGE = "https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/IMG-20251227-WA0017-5jdzyH4gZ4KQVUzTWq6VB3HXTyHtbN.jpg"

const suggestedPrompts = [
  "What is the cut-off mark for Software Engineering at FUOYE?",
  "Tell me about Tobix Technology and Ikeh Dominion",
  "How do I start learning React.js?",
  "Facebook Ads tips for a Nigerian business",
  "What courses does Tobix Tech offer?",
  "How do I get admission into FUOYE?",
]

export default function TobixAI() {
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const { messages, input, handleInputChange, handleSubmit, isLoading, append } = useChat({
    api: "/api/chat",
    initialMessages: [
      {
        id: "welcome",
        role: "assistant",
        content: "Hello! I'm TobixAI — the official AI for Tobix Technology, built by Ikeh Dominion. I can help with web development, digital marketing, FUOYE admissions, campus life, and Tobix Tech courses. What would you like to know?",
      },
    ],
  })

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // Directly append the suggestion as a user message — bypasses the input field entirely
  // so it works even without a form submit event.
  const handleSuggestedPrompt = (prompt: string) => {
    if (isLoading) return
    append({ role: "user", content: prompt })
  }

  return (
    <div className="min-h-screen bg-[#080d17] text-white">
      {/* Header */}
      <div className="pt-20 pb-6 px-4 text-center border-b border-white/5">
        <div className="max-w-3xl mx-auto">
          {/* Tobix branding strip */}
          <div className="flex items-center justify-center gap-3 mb-5">
            <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-cyan-400/30">
              <Image
                src={IKEH_IMAGE}
                alt="Ikeh Dominion"
                fill
                className="object-cover"
              />
            </div>
            <div className="text-left">
              <p className="text-white font-bold text-sm leading-tight">TobixAI</p>
              <p className="text-cyan-400 text-xs">by Ikeh Dominion · Tobix Technology</p>
            </div>
            <div className="ml-2 flex items-center gap-1 bg-green-400/10 border border-green-400/20 text-green-400 text-xs px-2 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              Online
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 mb-3">
            <Bot className="h-8 w-8 text-cyan-400" />
            <Sparkles className="h-4 w-4 text-cyan-300 animate-pulse" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold mb-2 text-white">
            TOBIX <span className="text-cyan-400">AI</span>
          </h1>
          <p className="text-slate-400 text-sm">Your expert guide for Tobix Tech courses, FUOYE admissions, web dev, and digital marketing</p>
          <p className="text-xs text-cyan-500 mt-1.5">Powered by Groq · Llama 3.3 70B · Built by Tobix Tech</p>
        </div>
      </div>

      {/* Main chat area */}
      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* Chat box */}
        <div className="bg-[#0c1525] border border-white/8 rounded-2xl overflow-hidden shadow-2xl">
          {/* Messages */}
          <ScrollArea className="h-[420px] p-4">
            <div className="space-y-5">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex items-start gap-3 ${message.role === "user" ? "flex-row-reverse" : ""}`}
                >
                  <Avatar className="w-8 h-8 shrink-0">
                    {message.role === "assistant" ? (
                      <AvatarFallback className="bg-cyan-500/20 border border-cyan-400/30">
                        <Bot className="w-4 h-4 text-cyan-400" />
                      </AvatarFallback>
                    ) : (
                      <AvatarFallback className="bg-sky-500/20 border border-sky-400/30">
                        <User className="w-4 h-4 text-sky-400" />
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <div className={`flex-1 max-w-[82%] ${message.role === "user" ? "text-right" : "text-left"}`}>
                    <div
                      className={`inline-block px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                        message.role === "user"
                          ? "bg-cyan-500 text-white rounded-tr-sm"
                          : "bg-white/5 border border-white/8 text-slate-200 rounded-tl-sm"
                      }`}
                    >
                      {message.content}
                    </div>
                  </div>
                </div>
              ))}
              {/* Loading dots */}
              {isLoading && (
                <div className="flex items-start gap-3">
                  <Avatar className="w-8 h-8 shrink-0">
                    <AvatarFallback className="bg-cyan-500/20 border border-cyan-400/30">
                      <Bot className="w-4 h-4 text-cyan-400" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="bg-white/5 border border-white/8 px-4 py-3 rounded-2xl rounded-tl-sm">
                    <div className="flex gap-1">
                      {[0, 1, 2].map((i) => (
                        <div
                          key={i}
                          className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce"
                          style={{ animationDelay: `${i * 0.1}s` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Suggested prompts (only when fresh) */}
          {messages.length <= 1 && (
            <div className="px-4 py-3 border-t border-white/5 bg-white/[0.02]">
              <p className="text-xs text-slate-500 mb-2 font-medium">Try asking:</p>
              <div className="flex flex-wrap gap-2">
                {suggestedPrompts.map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => handleSuggestedPrompt(prompt)}
                    className="text-xs bg-white/4 border border-white/10 text-slate-300 hover:text-cyan-400 hover:border-cyan-400/30 px-3 py-1.5 rounded-full transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input */}
          <form onSubmit={(e) => { e.preventDefault(); handleSubmit() }} className="p-4 border-t border-white/8">
            <div className="flex gap-2">
              <Textarea
                value={input ?? ""}
                onChange={handleInputChange}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault()
                    if (!input.trim() || isLoading) return
                    handleSubmit()
                  }
                }}
                placeholder="Ask about FUOYE, Tobix courses, web dev, ads..."
                className="min-h-[52px] max-h-[120px] resize-none bg-white/5 border-white/10 text-white placeholder-slate-500 focus:border-cyan-400/50 rounded-xl"
                disabled={isLoading}
              />
              <Button
                type="submit"
                size="icon"
                disabled={!input?.trim() || isLoading}
                className="h-[52px] w-[52px] bg-cyan-500 hover:bg-cyan-400 text-[#080d17] shrink-0 rounded-xl"
              >
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </div>
            <p className="text-xs text-slate-600 mt-2 text-center">Enter to send · Shift+Enter for new line</p>
          </form>
        </div>

        {/* Feature cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
          {[
            {
              icon: Zap,
              title: "Web Development",
              desc: "React, Next.js, TypeScript, Supabase, and full-stack patterns",
              color: "text-cyan-400",
              border: "border-cyan-400/15",
            },
            {
              icon: Brain,
              title: "Digital Marketing",
              desc: "Google Ads, Meta Ads, TikTok Ads, SEO, and growth strategies",
              color: "text-sky-400",
              border: "border-sky-400/15",
            },
            {
              icon: GraduationCap,
              title: "FUOYE Admissions",
              desc: "Cut-off marks, Post-UTME tips, department guides for FUOYE",
              color: "text-teal-400",
              border: "border-teal-400/15",
            },
          ].map((f) => (
            <div key={f.title} className={`bg-white/3 border ${f.border} rounded-2xl p-4`}>
              <f.icon className={`w-7 h-7 ${f.color} mb-2`} />
              <p className={`font-semibold text-sm ${f.color}`}>{f.title}</p>
              <p className="text-slate-500 text-xs mt-1 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* FUOYE Tools quick links */}
        <div className="mt-6 bg-[#0c1525] border border-white/8 rounded-2xl p-5">
          <p className="text-xs text-slate-500 uppercase tracking-widest mb-4 font-medium">FUOYE Student Tools</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Accommodation Finder", href: "/accommodation", icon: Home, color: "text-cyan-400" },
              { label: "Cut-off Marks", href: "/admission", icon: GraduationCap, color: "text-sky-400" },
              { label: "JAMB Guide", href: "/jamb-guide", icon: Brain, color: "text-teal-400" },
              { label: "Tobix Courses", href: "/courses", icon: Zap, color: "text-amber-400" },
            ].map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="flex items-center gap-2 bg-white/3 border border-white/8 hover:border-cyan-400/20 rounded-xl px-3 py-2.5 transition-colors group"
              >
                <link.icon className={`w-4 h-4 ${link.color} shrink-0`} />
                <span className="text-xs text-slate-300 group-hover:text-white transition-colors">{link.label}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Footer credit */}
        <div className="text-center mt-6 space-y-1">
          <p className="text-xs text-slate-600">
            Built by{" "}
            <span className="text-cyan-400 font-semibold">Ikeh Dominion</span>{" "}
            ·{" "}
            <span className="text-slate-500">Tobix Technology 💙</span>
          </p>
          <p className="text-xs text-slate-600">tobixtech@gmail.com</p>
        </div>
      </div>
    </div>
  )
}
