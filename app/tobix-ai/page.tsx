"use client"

import { useRef, useEffect, useState, useCallback } from "react"
import { useChat } from "@ai-sdk/react"
import type { UIMessage } from "ai"
import { Send, Bot, User, Sparkles, Zap, Brain, Loader2, GraduationCap, Home, ArrowUp } from "lucide-react"
import Link from "next/link"
import Image from "next/image"

const IKEH_IMAGE = "/ikeh-dominion.jpg"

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
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  // Fully controlled input — bypasses useChat's handleInputChange which breaks on mobile
  const [inputValue, setInputValue] = useState("")

  const { messages, status, append } = useChat({
    api: "/api/chat",
    // AI SDK v5 UIMessage format — content must be a parts array
    initialMessages: [
      {
        id: "welcome",
        role: "assistant",
        content: "Hello! I'm TobixAI — the official AI for Tobix Technology, built by Ikeh Dominion. I can help with web development, digital marketing, FUOYE admissions, campus life, and Tobix Tech courses. What would you like to know?",
        parts: [{ type: "text", text: "Hello! I'm TobixAI — the official AI for Tobix Technology, built by Ikeh Dominion. I can help with web development, digital marketing, FUOYE admissions, campus life, and Tobix Tech courses. What would you like to know?" }],
      } as UIMessage,
    ],
  })

  const isLoading = status === "streaming" || status === "submitted"

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const sendMessage = useCallback(async () => {
    const trimmed = inputValue.trim()
    if (!trimmed || isLoading) return
    setInputValue("")
    try {
      await append({ role: "user", content: trimmed })
    } catch (e) {
      console.error("TobixAI send error:", e)
    }
    textareaRef.current?.focus()
  }, [inputValue, isLoading, append, setInputValue])

  const handleSuggestion = useCallback(
    async (prompt: string) => {
      if (isLoading) return
      try {
        await append({ role: "user", content: prompt })
      } catch (e) {
        console.error("TobixAI suggestion error:", e)
      }
    },
    [isLoading, append]
  )

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="min-h-screen bg-[#080d17] text-white flex flex-col">
      {/* ── Header ── */}
      <div className="pt-20 pb-6 px-4 border-b border-white/5">
        <div className="max-w-3xl mx-auto flex flex-col items-center text-center">
          {/* Branding row */}
          <div className="flex items-center gap-3 mb-5">
            <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-cyan-400/30 shrink-0">
              <Image src={IKEH_IMAGE} alt="Ikeh Dominion" fill className="object-cover" />
            </div>
            <div className="text-left">
              <p className="text-white font-bold text-sm leading-tight">TobixAI</p>
              <p className="text-cyan-400 text-xs">by Ikeh Dominion · Tobix Technology</p>
            </div>
            <div className="flex items-center gap-1.5 bg-green-400/10 border border-green-400/20 text-green-400 text-xs px-2.5 py-1 rounded-full ml-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              Online
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 mb-3">
            <Bot className="h-7 w-7 text-cyan-400" />
            <Sparkles className="h-4 w-4 text-cyan-300 animate-pulse" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold mb-2">
            TOBIX <span className="text-cyan-400">AI</span>
          </h1>
          <p className="text-slate-400 text-sm max-w-md">
            Your expert guide for Tobix Tech courses, FUOYE admissions, web dev, and digital marketing
          </p>
          <p className="text-xs text-cyan-500/70 mt-1.5">Powered by Groq · Llama 3.3 70B · Built by Tobix Tech</p>
        </div>
      </div>

      {/* ── Main content ── */}
      <div className="flex-1 max-w-3xl w-full mx-auto px-4 py-6 flex flex-col gap-6">

        {/* Chat box */}
        <div className="bg-[#0c1525] border border-white/8 rounded-2xl overflow-hidden shadow-2xl flex flex-col">

          {/* Messages scroll area */}
          <div className="h-[420px] overflow-y-auto p-4 flex flex-col gap-4">
            {messages.map((message) => {
              // AI SDK v5: text lives in `parts` array. Fall back to legacy `content` string.
              const text = (() => {
                const parts = (message as UIMessage).parts
                if (Array.isArray(parts) && parts.length > 0) {
                  return parts
                    .filter((p): p is { type: "text"; text: string } => p.type === "text")
                    .map((p) => p.text)
                    .join("")
                }
                return typeof message.content === "string" ? message.content : ""
              })()

              return (
                <div
                  key={message.id}
                  className={`flex items-end gap-2.5 ${message.role === "user" ? "flex-row-reverse" : ""}`}
                >
                  {/* Avatar */}
                  <div
                    className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center border ${
                      message.role === "assistant"
                        ? "bg-cyan-500/15 border-cyan-400/30"
                        : "bg-sky-500/15 border-sky-400/30"
                    }`}
                  >
                    {message.role === "assistant" ? (
                      <Bot className="w-3.5 h-3.5 text-cyan-400" />
                    ) : (
                      <User className="w-3.5 h-3.5 text-sky-400" />
                    )}
                  </div>
                  {/* Bubble */}
                  <div
                    className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                      message.role === "user"
                        ? "bg-cyan-500 text-white rounded-br-sm"
                        : "bg-white/5 border border-white/8 text-slate-200 rounded-bl-sm"
                    }`}
                  >
                    {text}
                  </div>
                </div>
              )
            })}

            {/* Loading dots */}
            {isLoading && (
              <div className="flex items-end gap-2.5">
                <div className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center bg-cyan-500/15 border border-cyan-400/30">
                  <Bot className="w-3.5 h-3.5 text-cyan-400" />
                </div>
                <div className="bg-white/5 border border-white/8 px-4 py-3 rounded-2xl rounded-bl-sm">
                  <div className="flex gap-1">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce"
                        style={{ animationDelay: `${i * 0.15}s` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggested prompts — shown when fresh */}
          {messages.length <= 1 && (
            <div className="px-4 py-3 border-t border-white/5 bg-white/[0.015]">
              <p className="text-xs text-slate-500 mb-2.5 font-medium">Try asking:</p>
              <div className="flex flex-wrap gap-2">
                {suggestedPrompts.map((prompt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => { void handleSuggestion(prompt) }}
                    disabled={isLoading}
                    className="text-xs bg-white/4 border border-white/10 text-slate-300 hover:text-cyan-400 hover:border-cyan-400/30 disabled:opacity-40 px-3 py-1.5 rounded-full transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input area — plain textarea + useState for reliable mobile input */}
          <div className="p-3 border-t border-white/8">
            <div className="flex items-end gap-2">
              <div className="flex-1 relative">
                <textarea
                  ref={textareaRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about FUOYE, Tobix courses, web dev, ads..."
                  rows={2}
                  disabled={isLoading}
                  className="w-full resize-none bg-white/5 border border-white/10 focus:border-cyan-400/50 focus:outline-none text-white text-sm placeholder-slate-500 rounded-xl px-4 py-3 leading-relaxed disabled:opacity-50 transition-colors"
                  style={{ minHeight: "52px", maxHeight: "120px" }}
                />
              </div>
              <button
                type="button"
                onClick={() => { void sendMessage() }}
                disabled={!inputValue.trim() || isLoading}
                className="h-[52px] w-[52px] bg-cyan-500 hover:bg-cyan-400 disabled:bg-white/10 disabled:text-slate-500 text-slate-900 rounded-xl shrink-0 flex items-center justify-center transition-colors cursor-pointer"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                ) : (
                  <ArrowUp className="h-4 w-4" />
                )}
              </button>
            </div>
            <p className="text-xs text-slate-600 mt-1.5 text-center">Enter to send · Shift+Enter for new line</p>
          </div>
        </div>

        {/* Feature cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              icon: Zap,
              title: "Web Development",
              desc: "React, Next.js, TypeScript, Supabase, and full-stack patterns",
              color: "text-cyan-400",
              border: "border-cyan-400/15",
              bg: "bg-cyan-400/5",
            },
            {
              icon: Brain,
              title: "Digital Marketing",
              desc: "Google Ads, Meta Ads, TikTok Ads, SEO, and growth strategies",
              color: "text-sky-400",
              border: "border-sky-400/15",
              bg: "bg-sky-400/5",
            },
            {
              icon: GraduationCap,
              title: "FUOYE Admissions",
              desc: "Cut-off marks, Post-UTME tips, department guides for FUOYE",
              color: "text-teal-400",
              border: "border-teal-400/15",
              bg: "bg-teal-400/5",
            },
          ].map((f) => (
            <div key={f.title} className={`${f.bg} border ${f.border} rounded-2xl p-4`}>
              <f.icon className={`w-6 h-6 ${f.color} mb-2.5`} />
              <p className={`font-semibold text-sm ${f.color} mb-1`}>{f.title}</p>
              <p className="text-slate-500 text-xs leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* FUOYE quick links */}
        <div className="bg-[#0c1525] border border-white/8 rounded-2xl p-5">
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
                className="flex items-center gap-2 bg-white/3 border border-white/8 hover:border-cyan-400/25 rounded-xl px-3 py-2.5 transition-colors group"
              >
                <link.icon className={`w-4 h-4 ${link.color} shrink-0`} />
                <span className="text-xs text-slate-300 group-hover:text-white transition-colors leading-tight">
                  {link.label}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Footer credit */}
        <div className="text-center space-y-1 pb-4">
          <p className="text-xs text-slate-600">
            Built by <span className="text-cyan-400 font-semibold">Ikeh Dominion</span> · Tobix Technology
          </p>
          <p className="text-xs text-slate-600">tobixtech@gmail.com</p>
        </div>
      </div>
    </div>
  )
}
