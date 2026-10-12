"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Bot, Send, ShieldCheck, User, BadgeCheck, Sparkles, AlertTriangle, ExternalLink } from "lucide-react"

type Msg = {
  id: string
  sender: "student" | "lister" | "system" | "ai"
  body: string
  kind?: string
  created_at?: string
}

/**
 * Phase 2 chat (student side). Renders once TobixAI has handed the
 * conversation to the human agent. The student talks to the lister by
 * default; "/ai <question>" routes a one-off question to TobixAI.
 */
export function ListerChatView({
  sessionId,
  accommodationId,
}: {
  sessionId: string
  accommodationId: string
}) {
  const [messages, setMessages] = useState<Msg[]>([])
  const [listerName, setListerName] = useState("Agent")
  const [agreedPrice, setAgreedPrice] = useState<number | null>(null)
  const [agreementCode, setAgreementCode] = useState<string | null>(null)
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)
  const [blockNotice, setBlockNotice] = useState<string | null>(null)
  const [proposalSent, setProposalSent] = useState(false)
  const [proposalSending, setProposalSending] = useState(false)
  const [proposalError, setProposalError] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/accommodation/lister-chat?session_id=${encodeURIComponent(sessionId)}&accommodation_id=${encodeURIComponent(accommodationId)}`,
      )
      const data = await res.json()
      if (data.agentJoined) {
        setMessages(data.messages ?? [])
        setListerName(data.listerName ?? "Agent")
        setAgreedPrice(data.agreedPrice ?? null)
        setAgreementCode(data.agreementCode ?? null)
      }
    } catch {
      // ignore transient errors
    } finally {
      setLoaded(true)
    }
  }, [sessionId, accommodationId])

  useEffect(() => {
    load()
    const t = setInterval(load, 8000)
    return () => clearInterval(t)
  }, [load])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  async function send() {
    const text = input.trim()
    if (!text || sending) return
    setBlockNotice(null)
    setSending(true)
    const isAi = /^\/ai\b/i.test(text)
    const question = text.replace(/^\/ai\b/i, "").trim()

    // optimistic
    const tempId = `temp-${Date.now()}`
    setMessages((prev) => [
      ...prev,
      { id: tempId, sender: "student", body: isAi ? `/ai ${question}` : text, kind: isAi ? "ai_question" : "text" },
      ...(isAi
        ? [{ id: `pending-${tempId}`, sender: "ai" as const, body: "TobixAI is thinking…", kind: "ai_pending" }]
        : []),
    ])
    setInput("")

    try {
      if (isAi) {
        if (!question) {
          setSending(false)
          return
        }
        const res = await fetch("/api/accommodation/lister-chat/ask-ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: sessionId, accommodation_id: accommodationId, question }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || "TobixAI could not answer right now")
        if (data.message) {
          setMessages((prev) => [
            ...prev.filter((message) => message.id !== `pending-${tempId}`),
            data.message,
          ])
        }
      } else {
        const res = await fetch("/api/accommodation/lister-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: sessionId, accommodation_id: accommodationId, body: text }),
        })
        const data = await res.json()
        if (data.blocked) {
          // remove optimistic message, show notice
          setMessages((prev) => prev.filter((m) => m.id !== tempId))
          setBlockNotice(data.reason)
        }
      }
    } catch {
      setBlockNotice("TobixAI could not respond right now. Please try again.")
      setMessages((prev) => prev.filter((m) => m.id !== tempId && m.id !== `pending-${tempId}`))
    } finally {
      setSending(false)
      load()
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Agent-joined banner */}
      <div className="px-5 py-2.5 bg-emerald-400/5 border-b border-emerald-400/15 flex items-center gap-2 flex-wrap">
        <BadgeCheck size={14} className="text-emerald-400 shrink-0" />
        <span className="text-xs text-emerald-300 font-medium">Agent joined</span>
        {agreedPrice != null && (
          <>
            <span className="text-slate-600 text-xs">|</span>
            <span className="text-xs text-slate-300">
              Agreed &#8358;{agreedPrice.toLocaleString()}
            </span>
          </>
        )}
        {agreementCode && (
          <>
            <span className="text-slate-600 text-xs">|</span>
            <span className="text-xs text-cyan-300 font-mono">{agreementCode}</span>
            <a href={`/booking/${encodeURIComponent(agreementCode)}`} className="ml-1 inline-flex items-center gap-1 rounded-lg bg-cyan-500/15 px-2 py-1 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/25"><ExternalLink size={11} /> Open booking</a>
          </>
        )}
        <button
          type="button"
          onClick={async () => {
            if (proposalSending || proposalSent) return
            setProposalSending(true)
            setProposalError(null)
            try {
              const res = await fetch("/api/accommodation/roommate-proposal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId, accommodationId, accommodationName: agreementCode ? `Accommodation ${agreementCode}` : "This accommodation", price: agreedPrice, message: "I found this accommodation while negotiating. Please review it and let me know if you agree." }) })
              const data = await res.json().catch(() => ({}))
              if (!res.ok) throw new Error(data.error || "The proposal could not be sent")
              setProposalSent(true)
              await load()
            } catch (error) {
              setProposalError(error instanceof Error ? error.message : "The proposal could not be sent")
            } finally {
              setProposalSending(false)
            }
          }}
          disabled={proposalSending || proposalSent}
          className="ml-auto rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-400/20"
        >{proposalSending ? "Sending…" : proposalSent ? "Sent to roommate" : "Share with roommate"}</button>
        {proposalError && <span role="alert" className="basis-full text-[11px] font-medium text-rose-300">{proposalError}</span>}
        <span className="text-[11px] text-slate-500">Type /ai to ask TobixAI</span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {!loaded ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex gap-1">
              <span className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce [animation-delay:0ms]" />
              <span className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce [animation-delay:150ms]" />
              <span className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce [animation-delay:300ms]" />
            </div>
          </div>
        ) : (
          messages.map((m) => {
            if (m.kind === "system") {
              return (
                <div key={m.id} className="flex justify-center">
                  <div className="max-w-[90%] text-center text-[11px] text-slate-400 bg-slate-800/60 border border-slate-700/50 rounded-full px-3 py-1.5 leading-relaxed">
                    {m.body}
                  </div>
                </div>
              )
            }
            if (m.kind === "payment_sticker") {
              return (
                <div key={m.id} className="flex justify-center">
                  <div className="max-w-[90%] flex items-start gap-2 bg-emerald-500/10 border border-emerald-400/30 rounded-xl px-3 py-2.5">
                    <ShieldCheck size={15} className="text-emerald-400 shrink-0 mt-0.5" />
                    <span className="text-emerald-200 text-xs leading-relaxed">{m.body}</span>
                  </div>
                </div>
              )
            }
            const isStudent = m.sender === "student"
            const isAi = m.sender === "ai"
            const isAiPending = m.kind === "ai_pending"
            return (
              <div key={m.id} className={`flex ${isStudent ? "justify-end" : "justify-start"}`}>
                {!isStudent && (
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center mr-2 mt-1 shrink-0 border ${
                      isAi ? "bg-cyan-500/20 border-cyan-400/30" : "bg-emerald-500/20 border-emerald-400/30"
                    }`}
                  >
                    {isAi ? <Bot size={12} className="text-cyan-400" /> : <User size={12} className="text-emerald-400" />}
                  </div>
                )}
                <div className="flex flex-col max-w-[80%]">
                  {!isStudent && (
                    <span className={`text-[10px] mb-0.5 ${isAi ? "text-cyan-400" : "text-emerald-400"}`}>
                      {isAi ? "TobixAI" : listerName}
                    </span>
                  )}
                  <div
                    className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                      isStudent
                        ? "bg-cyan-500 text-slate-900 font-medium rounded-br-sm"
                        : isAi
                          ? "bg-slate-800/80 text-slate-200 rounded-bl-sm border border-cyan-700/40"
                          : "bg-slate-800/80 text-slate-200 rounded-bl-sm border border-slate-700/50"
                    }`}
                  >
                    {m.kind === "ai_question" ? (
                      <span className="flex items-center gap-1.5">
                        <Sparkles size={12} className="shrink-0" />
                        {m.body.replace(/^\/ai\s*/i, "")}
                      </span>
                    ) : isAiPending ? (
                      <span className="flex items-center gap-1.5 text-slate-400" aria-live="polite">
                        <span>TobixAI is thinking</span>
                        <span className="inline-flex gap-0.5" aria-hidden="true">
                          <span className="animate-bounce">.</span><span className="animate-bounce [animation-delay:150ms]">.</span><span className="animate-bounce [animation-delay:300ms]">.</span>
                        </span>
                      </span>
                    ) : (
                      m.body
                    )}
                  </div>
                </div>
              </div>
            )
          })
        )}
        <div ref={endRef} />
      </div>

      {/* Block notice */}
      {blockNotice && (
        <div className="mx-4 mb-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 flex items-start gap-2">
          <AlertTriangle size={14} className="text-amber-400 shrink-0 mt-0.5" />
          <p className="text-amber-200 text-xs leading-relaxed">{blockNotice}</p>
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          send()
        }}
        className="border-t border-slate-700/50 p-3 flex items-center gap-2 bg-slate-900/40"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Message ${listerName}  ·  /ai to ask TobixAI`}
          className="flex-1 bg-slate-800/80 border border-slate-700/60 rounded-full px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/50"
          maxLength={1000}
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="w-10 h-10 rounded-full bg-emerald-500 text-slate-900 flex items-center justify-center disabled:opacity-40 transition-opacity shrink-0"
          aria-label="Send message"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  )
}
