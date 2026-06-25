"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import {
  MessageSquare, Send, Loader2, ArrowLeft, ShieldCheck,
  BadgeCheck, AlertTriangle, CircleDollarSign,
} from "lucide-react"

type Conversation = {
  session_id: string
  accommodation_id: string
  accommodation_name: string | null
  student_name: string | null
  agreed_price: number | null
  agreement_code: string | null
  agent_joined_at: string | null
  lister_unread: number
  updated_at: string
}

type ChatMessage = {
  id: string
  sender: "student" | "lister" | "system"
  body: string
  kind: string
  blocked?: boolean
  block_reason?: string | null
  created_at: string
}

const naira = (n: number | null) =>
  n == null ? "—" : `NGN ${Number(n).toLocaleString("en-NG")}`

export function ListerInbox({ token }: { token: string }) {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)
  const [active, setActive] = useState<Conversation | null>(null)

  const loadList = useCallback(async () => {
    try {
      const res = await fetch(`/api/lister/chats?token=${encodeURIComponent(token)}`)
      const data = await res.json()
      setConversations(data.conversations ?? [])
    } catch {
      /* ignore */
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    loadList()
    const id = setInterval(loadList, 12000)
    return () => clearInterval(id)
  }, [loadList])

  if (active) {
    return (
      <ListerThread
        token={token}
        conversation={active}
        onBack={() => {
          setActive(null)
          loadList()
        }}
      />
    )
  }

  return (
    <div className="rounded-2xl border border-slate-700/50 bg-slate-900/40 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-700/50">
        <MessageSquare size={16} className="text-cyan-400" />
        <h3 className="font-semibold text-slate-100 text-sm">Student Chats</h3>
        <span className="ml-auto text-[11px] text-slate-500">
          Price already agreed via TobixAI
        </span>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-10 text-slate-500">
          <Loader2 className="animate-spin" size={18} />
        </div>
      ) : conversations.length === 0 ? (
        <div className="px-4 py-8 text-center text-slate-500 text-sm">
          No student chats yet. When a student agrees a price with TobixAI on one
          of your approved listings, the conversation appears here.
        </div>
      ) : (
        <ul className="divide-y divide-slate-800">
          {conversations.map((c) => (
            <li key={`${c.session_id}-${c.accommodation_id}`}>
              <button
                onClick={() => setActive(c)}
                className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-800/40 transition-colors"
              >
                <div className="w-9 h-9 rounded-full bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center shrink-0">
                  <span className="text-cyan-300 text-xs font-semibold">
                    {(c.student_name ?? "S").slice(0, 1).toUpperCase()}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-slate-100 text-sm font-medium truncate">
                    {c.student_name ?? "Student"}
                    <span className="text-slate-500 font-normal"> · {c.accommodation_name ?? "Listing"}</span>
                  </p>
                  <p className="text-[12px] text-emerald-300/90 font-medium">
                    Agreed {naira(c.agreed_price)}
                    {c.agreement_code ? ` · ${c.agreement_code}` : ""}
                  </p>
                </div>
                {c.lister_unread > 0 && (
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shrink-0" />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ListerThread({
  token,
  conversation,
  onBack,
}: {
  token: string
  conversation: Conversation
  onBack: () => void
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)
  const [blockNotice, setBlockNotice] = useState<string | null>(null)
  const endRef = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/lister/chats?token=${encodeURIComponent(token)}&session_id=${encodeURIComponent(
          conversation.session_id,
        )}&accommodation_id=${encodeURIComponent(conversation.accommodation_id)}`,
      )
      const data = await res.json()
      setMessages(data.messages ?? [])
    } catch {
      /* ignore */
    }
  }, [token, conversation])

  useEffect(() => {
    load()
    const id = setInterval(load, 6000)
    return () => clearInterval(id)
  }, [load])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  async function send() {
    const body = input.trim()
    if (!body || sending) return
    setSending(true)
    setBlockNotice(null)
    try {
      const res = await fetch("/api/lister/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          session_id: conversation.session_id,
          accommodation_id: conversation.accommodation_id,
          body,
        }),
      })
      const data = await res.json()
      if (data.blocked) {
        setBlockNotice(data.message)
        await load()
      } else {
        setInput("")
        await load()
      }
    } catch {
      setBlockNotice("Could not send. Please try again.")
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="rounded-2xl border border-slate-700/50 bg-slate-900/40 overflow-hidden flex flex-col h-[32rem]">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-700/50">
        <button onClick={onBack} className="text-slate-400 hover:text-slate-200">
          <ArrowLeft size={18} />
        </button>
        <div className="min-w-0">
          <p className="text-slate-100 text-sm font-semibold truncate">
            {conversation.student_name ?? "Student"}
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            {conversation.accommodation_name ?? "Listing"}
          </p>
        </div>
      </div>

      {/* Pinned agreed price */}
      <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border-b border-emerald-400/20">
        <BadgeCheck size={14} className="text-emerald-400 shrink-0" />
        <p className="text-emerald-200 text-xs font-medium">
          Locked price: {naira(conversation.agreed_price)}
          {conversation.agreement_code ? ` · Code ${conversation.agreement_code}` : ""}
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
        {messages.map((m) => {
          if (m.kind === "payment_sticker") {
            return (
              <div key={m.id} className="flex justify-center">
                <div className="flex items-center gap-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-3 py-2 max-w-[85%]">
                  <CircleDollarSign size={16} className="text-emerald-400 shrink-0" />
                  <p className="text-emerald-200 text-xs leading-relaxed">{m.body}</p>
                </div>
              </div>
            )
          }
          if (m.sender === "system") {
            return (
              <div key={m.id} className="flex justify-center">
                <p className="text-[11px] text-slate-500 bg-slate-800/60 rounded-full px-3 py-1">
                  {m.body}
                </p>
              </div>
            )
          }
          const isLister = m.sender === "lister"
          return (
            <div key={m.id} className={`flex ${isLister ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                  isLister
                    ? "bg-cyan-600 text-white rounded-br-sm"
                    : "bg-slate-800 text-slate-100 rounded-bl-sm"
                } ${m.blocked ? "opacity-60 ring-1 ring-red-500/40" : ""}`}
              >
                <p>{m.body}</p>
                {m.blocked && (
                  <p className="mt-1 flex items-center gap-1 text-[10px] text-red-300">
                    <AlertTriangle size={10} /> Blocked — not delivered
                  </p>
                )}
              </div>
            </div>
          )
        })}
        <div ref={endRef} />
      </div>

      {/* Block notice */}
      {blockNotice && (
        <div className="mx-3 mb-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 flex items-start gap-2">
          <AlertTriangle size={13} className="text-red-400 shrink-0 mt-0.5" />
          <p className="text-red-200 text-[11px] leading-relaxed">{blockNotice}</p>
        </div>
      )}

      {/* Safety hint */}
      <div className="px-3 py-1.5 border-t border-slate-800 flex items-center gap-1.5">
        <ShieldCheck size={12} className="text-slate-500 shrink-0" />
        <p className="text-[10px] text-slate-500">
          Keep all payments on Tobix escrow. Sharing bank details is blocked.
        </p>
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          send()
        }}
        className="px-3 py-3 border-t border-slate-700/50 flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Message the student…"
          className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-xl px-3.5 flex items-center justify-center"
        >
          {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
        </button>
      </form>
    </div>
  )
}
