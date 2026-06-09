"use client"

/**
 * Admission FAQ Assistant (inline widget)
 * ───────────────────────────────────────
 * A compact, focused chat widget for admission questions that reuses
 * the proven /api/chat streaming endpoint (same one powering /tobix-ai).
 * It seeds the conversation with admission-specific quick questions and
 * renders inline — designed to drop onto the admission page so students
 * get instant answers about cut-offs, deadlines, fees and eligibility
 * without leaving the page.
 */

import { useRef, useEffect, useState } from "react"
import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import type { UIMessage } from "ai"
import { Send, Bot, User, Loader2, Sparkles } from "lucide-react"

function getMsgText(message: UIMessage): string {
  if (Array.isArray(message.parts) && message.parts.length > 0) {
    return message.parts
      .filter((p): p is { type: "text"; text: string } => p.type === "text")
      .map((p) => p.text)
      .join("")
  }
  const maybeContent = (message as unknown as { content?: unknown }).content
  return typeof maybeContent === "string" ? maybeContent : ""
}

const QUICK_QUESTIONS = [
  "When is the FUOYE Post-UTME deadline?",
  "How much are FUOYE school fees for new students?",
  "I scored 210 in JAMB — what can I study at FUOYE?",
  "How is the FUOYE screening aggregate calculated?",
]

export function AdmissionFaqAssistant() {
  const [input, setInput] = useState("")
  const scrollRef = useRef<HTMLDivElement>(null)

  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  })

  const isLoading = status === "submitted" || status === "streaming"

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
  }, [messages])

  const submit = (text: string) => {
    const t = text.trim()
    if (!t || isLoading) return
    sendMessage({ text: t })
    setInput("")
  }

  return (
    <div className="bg-[#0f1929] border border-white/10 rounded-2xl overflow-hidden flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-white/8">
        <div className="w-9 h-9 rounded-xl bg-cyan-400/15 border border-cyan-400/30 flex items-center justify-center">
          <Sparkles className="h-4 w-4 text-cyan-400" />
        </div>
        <div>
          <p className="text-white font-bold text-sm leading-tight">Ask about FUOYE Admission</p>
          <p className="text-slate-500 text-[11px]">Cut-offs, deadlines, fees, eligibility</p>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="max-h-96 overflow-y-auto px-5 py-4 space-y-4">
        {messages.length === 0 ? (
          <div className="space-y-3">
            <p className="text-slate-400 text-sm leading-relaxed">
              Hi! Ask me anything about getting into FUOYE — or tap a question to start:
            </p>
            <div className="grid gap-2">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => submit(q)}
                  className="text-left text-xs text-cyan-300 bg-cyan-400/[0.07] hover:bg-cyan-400/15 border border-cyan-400/20 rounded-xl px-3 py-2.5 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => {
            const isUser = m.role === "user"
            return (
              <div key={m.id} className={`flex gap-2.5 ${isUser ? "flex-row-reverse" : ""}`}>
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    isUser ? "bg-cyan-400/15 border border-cyan-400/30" : "bg-white/5 border border-white/10"
                  }`}
                >
                  {isUser ? (
                    <User className="h-3.5 w-3.5 text-cyan-400" />
                  ) : (
                    <Bot className="h-3.5 w-3.5 text-slate-300" />
                  )}
                </div>
                <div
                  className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed max-w-[85%] whitespace-pre-wrap ${
                    isUser
                      ? "bg-cyan-400 text-[#080d17] font-medium"
                      : "bg-white/5 text-gray-200 border border-white/8"
                  }`}
                >
                  {getMsgText(m) || (isLoading ? "…" : "")}
                </div>
              </div>
            )
          })
        )}

        {isLoading && messages[messages.length - 1]?.role === "user" && (
          <div className="flex gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
              <Bot className="h-3.5 w-3.5 text-slate-300" />
            </div>
            <div className="rounded-2xl px-3.5 py-2.5 bg-white/5 border border-white/8">
              <Loader2 className="h-4 w-4 text-cyan-400 animate-spin" />
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit(input)
        }}
        className="border-t border-white/8 p-3 flex items-center gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your admission question…"
          className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-400"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="bg-cyan-400 hover:bg-cyan-300 disabled:opacity-40 disabled:cursor-not-allowed text-[#080d17] font-bold w-10 h-10 rounded-xl flex items-center justify-center transition-colors shrink-0"
          aria-label="Send"
        >
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </form>
    </div>
  )
}
