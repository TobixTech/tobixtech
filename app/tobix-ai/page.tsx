"use client"

import { AppLink } from "@/components/unibix/install-prompt"
import {isLimitResponse,openLimitPrompt} from "@/public/uni-assets/limit-prompt.js"
import { useRef, useEffect, useState, useCallback, memo } from "react"
import type { ReactNode } from "react"
import { parseMessage, parseInline } from "@/lib/tobix-ai/markdown"
import type { Inline } from "@/lib/tobix-ai/markdown"
import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import type { UIMessage } from "ai"
import { ensureProfile, getLocalUserInfo } from "@/lib/user-profile"
import {
  MapPin,
  Home,
  GraduationCap,
  BookOpen,
  Users,
  Zap,
  Heart,
  MessageCircle,
  ChevronRight,
  Sparkles,
  ArrowUp,
  Bot,
  Mic,
  MicOff,
  Loader2,
  ArrowDown,
  ArrowUpRight,
} from "lucide-react"
import Link from "next/link"

// ── Helpers ──────────────────────────────────────────────────────────────────

function getMsgText(message: UIMessage): string {
  if (Array.isArray(message.parts) && message.parts.length > 0) {
    return message.parts
      .filter((p): p is { type: "text"; text: string } => p.type === "text")
      .map((p) => p.text)
      .join("")
  }
  return ""
}

// ── Data ──────────────────────────────────────────────────────────────────────

const WELCOME_TEXT =
  "Hey there. I'm TTXF — your personal guide on Tobix Tech. Whether you need help finding accommodation near FUOYE, understanding your admission chances, figuring out which course to take, or just want someone to talk things through — I'm right here. What's on your mind?"

const QUICK_ACTIONS = [
  {
    icon: MapPin,
    label: "Where is FUOYE Admin Office?",
    color: "text-cyan-400",
    bg: "bg-cyan-400/10 border-cyan-400/20 hover:border-cyan-400/50 hover:bg-cyan-400/15",
  },
  {
    icon: Home,
    label: "Find accommodation near FUOYE",
    color: "text-teal-400",
    bg: "bg-teal-400/10 border-teal-400/20 hover:border-teal-400/50 hover:bg-teal-400/15",
  },
  {
    icon: GraduationCap,
    label: "What's the cut-off for Medicine at FUOYE?",
    color: "text-sky-400",
    bg: "bg-sky-400/10 border-sky-400/20 hover:border-sky-400/50 hover:bg-sky-400/15",
  },
  {
    icon: BookOpen,
    label: "What courses does Tobix Tech offer?",
    color: "text-violet-400",
    bg: "bg-violet-400/10 border-violet-400/20 hover:border-violet-400/50 hover:bg-violet-400/15",
  },
  {
    icon: Users,
    label: "Help me find a roommate for FUOYE",
    color: "text-amber-400",
    bg: "bg-amber-400/10 border-amber-400/20 hover:border-amber-400/50 hover:bg-amber-400/15",
  },
  {
    icon: Heart,
    label: "I need encouragement for my admission",
    color: "text-rose-400",
    bg: "bg-rose-400/10 border-rose-400/20 hover:border-rose-400/50 hover:bg-rose-400/15",
  },
]

const NAV_LINKS = [
  { label: "Accommodation", href: "/accommodation", icon: Home },
  { label: "Admission", href: "/admission", icon: GraduationCap },
  { label: "Courses", href: "/courses", icon: BookOpen },
  { label: "Community", href: "/community", icon: Users },
]

// ── Typing indicator ──────────────────────────────────────────────────────────

function TypingDots() {
  return (
    <div className="flex items-end gap-2.5 animate-fadeInUp">
      <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center bg-gradient-to-br from-cyan-500/20 to-teal-500/20 border border-cyan-400/30 shadow-[0_0_12px_rgba(6,182,212,0.15)]">
        <Bot className="w-4 h-4 text-cyan-400" />
      </div>
      <div className="bg-[#0f1c2e] border border-white/8 px-4 py-3 rounded-2xl rounded-bl-sm shadow-md">
        <div className="flex gap-1.5 items-center h-4">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-cyan-400 inline-block"
              style={{
                animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Safe, readable assistant responses ─────────────────────────────────────

function InlineContent({ tokens }: { tokens: Inline[] }) {
  return <>{tokens.map((token, i): ReactNode => {
    switch (token.kind) {
      case "text": return <span key={i} className="whitespace-pre-wrap">{token.text}</span>
      case "code": return <code key={i} className="rounded bg-white/10 px-1 py-0.5 text-[0.9em] text-cyan-100 [overflow-wrap:anywhere]">{token.text}</code>
      case "strong": return <strong key={i} className="font-semibold text-slate-100"><InlineContent tokens={token.children}/></strong>
      case "em": return <em key={i}><InlineContent tokens={token.children}/></em>
      case "link":
        return <a key={i} href={token.href}
          target={token.external ? "_blank" : undefined}
          rel={token.external ? "noopener noreferrer" : undefined}
          title={token.href}
          className="inline text-cyan-300 decoration-cyan-500/70 underline underline-offset-4 hover:text-cyan-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300 rounded-sm [overflow-wrap:anywhere]">
          {token.label}{token.external && token.label !== token.host && <span className="text-xs text-slate-400"> ({token.host})</span>}
          <ArrowUpRight aria-hidden="true" className="inline-block ml-0.5 h-3.5 w-3.5 align-[-2px]"/>
        </a>
    }
  })}</>
}

const AssistantText = memo(function AssistantText({ text, pending }: { text: string; pending: boolean }) {
  const blocks = parseMessage(text)
  return (
    <div className="min-w-0 max-w-full space-y-3 text-[15px] leading-7 text-slate-200 sm:text-base [overflow-wrap:anywhere]">
      {blocks.map((block, i) => {
        const last = pending && i === blocks.length - 1
        const render = (value: string, partial = last) => <InlineContent tokens={parseInline(value, partial)}/>
        if (block.kind === "code") return <div key={i} className="min-w-0 overflow-hidden rounded-xl border border-white/10 bg-[#070d16]">
          {block.language && <div className="border-b border-white/10 px-3 py-1.5 text-xs text-slate-400">{block.language}</div>}
          <pre tabIndex={0} className="max-w-full overflow-x-auto px-3 py-3 text-xs leading-6"><code>{block.text}</code></pre>
        </div>
        if (block.kind === "list") {
          const Tag = block.ordered ? "ol" : "ul"
          return <Tag key={i} start={block.ordered ? block.start : undefined}
            className={`ml-5 space-y-2 pl-1 marker:text-slate-400 ${block.ordered ? "list-decimal" : "list-disc"}`}>
            {block.items.map((item, j) => <li key={j} className="min-w-0 pl-0.5">{render(item, last && j === block.items.length - 1)}</li>)}
          </Tag>
        }
        if (block.kind === "heading") return <h2 key={i} className="pt-1 text-base font-semibold text-slate-100 sm:text-lg">{render(block.text)}</h2>
        if (block.kind === "quote") return <blockquote key={i} className="border-l-2 border-cyan-400/40 pl-3 text-slate-300">{render(block.text)}</blockquote>
        return <p key={i}>{render(block.text)}</p>
      })}
    </div>
  )
})

const MessageBubble = memo(function MessageBubble({ message, pending }: { message: UIMessage; pending: boolean }) {
  const text = getMsgText(message)
  if (!text.trim()) return null
  if (message.role === "assistant") {
    // No avatar column or narrow chat bubble: study summaries, lists and links use the entire available width.
    return <article className="w-full min-w-0 py-1.5">
      <div className="mb-2 flex items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-cyan-400/20 bg-cyan-400/10">
          <Sparkles className="h-4 w-4 text-cyan-300" aria-hidden="true"/>
        </span>
        <span className="text-xs font-semibold text-slate-400">TobixAI</span>
      </div>
      <AssistantText text={text} pending={pending}/>
    </article>
  }
  return <div className="flex w-full min-w-0 justify-end">
    <div className="max-w-[88%] min-w-0 rounded-2xl rounded-br-sm border border-cyan-400/15 bg-[#173341] px-3.5 py-2.5 text-[15px] leading-relaxed text-slate-100 whitespace-pre-wrap [overflow-wrap:anywhere] sm:max-w-[80%]">
      {text}
    </div>
  </div>
})

// ── Main page ─────────────────────────────────────────────────────────────────

export default function TTXFPage() {
  const [inApp,setInApp]=useState(false)
  useEffect(()=>{
    setInApp(document.documentElement.hasAttribute("data-unibix"))
  },[])
  const listRef = useRef<HTMLDivElement>(null)
  const followLatestRef = useRef(true)
  const [showLatest,setShowLatest] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [inputValue, setInputValue] = useState("")
  const [profileName, setProfileName] = useState(() => getLocalUserInfo()?.name?.trim() ?? "")
  const [isRecording, setIsRecording] = useState(false)

  useEffect(() => {
    const name = getLocalUserInfo()?.name?.trim() ?? ""
    if (name) setProfileName(name)
  void ensureProfile()
  }, [])
  const [isTranscribing, setIsTranscribing] = useState(false)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])

  const [chatNotice,setChatNotice]=useState("")
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat",fetch:async(input,init)=>{
      const route=window.location.href
      const response=await fetch(input,init)
      if(response.status===429){
        const body=await response.clone().json().catch(()=>null)
        if(isLimitResponse(response.status,body,"ai")&&window.location.href===route){
          setChatNotice("Daily credits used. Come back after midnight WAT.")
          void openLimitPrompt("ai",()=>window.location.href===route)
        }
      }
      return response
    }}),
    onError:()=>setChatNotice(previous=>previous||"TobixAI is temporarily unavailable. Please try again."),
    messages: [
      {
        id: "ttxf-welcome",
        role: "assistant",
        parts: [{ type: "text", text: WELCOME_TEXT }],
      } as UIMessage,
    ],
  })

  const isStreaming = status === "streaming" || status === "submitted"

  const scrollLatest = useCallback(() => {
    const list = listRef.current
    followLatestRef.current = true
    setShowLatest(false)
    if (list) list.scrollTop = list.scrollHeight
  }, [])

  const onChatScroll = useCallback(() => {
    const list = listRef.current
    if (!list) return
    const nearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 80
    followLatestRef.current = nearBottom
    setShowLatest(!nearBottom)
  }, [])

  useEffect(() => {
    if (messages.length > 1 && followLatestRef.current) scrollLatest()
  }, [messages, isStreaming, scrollLatest])

  useEffect(() => {
    const field = textareaRef.current
    if (field) {
      field.style.height = "auto"
      field.style.height = `${Math.min(field.scrollHeight, 120)}px`
    }
  }, [inputValue])

  const handleSend = useCallback(() => {
    const trimmed = inputValue.trim()
    if (!trimmed || isStreaming) return
    setInputValue("")
    setChatNotice("")
    scrollLatest()
    sendMessage({ text: trimmed })
    textareaRef.current?.focus()
  }, [inputValue, isStreaming, sendMessage, scrollLatest])

  const handleQuickAction = useCallback(
    (label: string) => {
      if (isStreaming) return
      setChatNotice("")
      scrollLatest()
      sendMessage({ text: label })
    },
    [isStreaming, sendMessage, scrollLatest],
  )

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      handleSend()
    }
  }

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream, { mimeType: "audio/webm" })
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop())
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" })
        await transcribeAudio(audioBlob)
      }

      mediaRecorder.start()
      setIsRecording(true)
    } catch (error) {
      console.error("[v0] Microphone access denied:", error)
    }
  }, [])

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
    }
  }, [isRecording])

  const transcribeAudio = async (audioBlob: Blob) => {
    setIsTranscribing(true)
    try {
      const formData = new FormData()
      formData.append("audio", audioBlob, "recording.webm")

      const response = await fetch("/api/transcribe", {
        method: "POST",
        body: formData,
      })

      if (response.ok) {
        const { text } = await response.json()
        if (text) {
          setInputValue(text)
          textareaRef.current?.focus()
        }
      }
    } catch (error) {
      console.error("[v0] Transcription error:", error)
    }
    setIsTranscribing(false)
  }

  const handleVoiceButton = useCallback(() => {
    if (isRecording) {
      stopRecording()
    } else {
      startRecording()
    }
  }, [isRecording, startRecording, stopRecording])

  const showQuickActions = messages.length <= 1
  const lastQuestion = messages.findLast(message => message.role === "user")
  const showUniBixLink = lastQuestion && /\b(unibix|android|cbt|offline|exam|reading|study|revision|[a-z]{2,8} ?[0-9]{3})\b/i.test(getMsgText(lastQuestion))

  return (
    <div className="min-h-screen min-w-0 bg-[#060c18] text-white flex flex-col">

      {/* ── Hero header ───────────────────────────────────────────────��──── */}
      {inApp ? <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-3 py-3 sm:px-5">
        <div className="rounded-2xl bg-cyan-300/10 p-3 text-cyan-200"><Sparkles/></div>
        <div><h1 className="text-xl font-bold">TobixAI</h1><p className="text-xs text-slate-400">Your study assistant · Powered by FrixTalk</p></div>
      </div> : <div className="pt-20 pb-0">
        <div className="max-w-2xl mx-auto px-4 text-center">

          {/* FrixTalk partnership badge */}
          <div className="inline-flex items-center gap-2 bg-violet-500/10 border border-violet-400/25 text-violet-300 text-xs px-3 py-1.5 rounded-full mb-5 font-medium tracking-wide">
            <Sparkles className="w-3 h-3 text-violet-400" />
            Partnered & powered by FrixTalk
          </div>

          {/* TTXF logo mark */}
          <div className="relative inline-flex items-center justify-center mb-4">
            {/* Outer glow ring */}
            <div className="absolute inset-0 rounded-full bg-cyan-400/10 blur-xl scale-150 animate-pulse" />
            <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-teal-500/10 border border-cyan-400/30 flex items-center justify-center shadow-[0_0_30px_rgba(6,182,212,0.2)]">
              <span className="text-xl font-black text-cyan-400 tracking-tighter">TX</span>
            </div>
          </div>

          <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-2">
            <span className="text-white">TTX</span>
            <span className="bg-gradient-to-r from-cyan-400 to-teal-400 bg-clip-text text-transparent">F</span>
          </h1>
          <p className="text-slate-400 text-sm md:text-base max-w-sm mx-auto leading-relaxed mb-1">
            Your heart-to-heart AI companion. Ask about FUOYE, Tobix, accommodation, admission, tech, or just talk.
          </p>
          <p className="text-xs text-cyan-500/60 mb-6">
            Connected to FrixTalk &middot; Built by Tobix Technology
          </p>

          {/* Status badge */}
          <div className="inline-flex items-center gap-1.5 bg-green-400/8 border border-green-400/20 text-green-400 text-xs px-3 py-1.5 rounded-full mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 shadow-[0_0_6px_#4ade80] animate-pulse" />
            TTXF is online and ready
          </div>
        </div>
      </div>}

      {/* ── Chat container ───────────────────────────────────────────────── */}
      <div className="flex-1 min-w-0 max-w-3xl w-full mx-auto px-2 pb-5 flex flex-col gap-4 sm:px-4">

        {/* Messages area */}
        <div className="min-w-0 bg-[#0a1628]/80 border border-white/8 rounded-2xl overflow-hidden flex flex-col sm:rounded-3xl">

          {/* Messages scroll independently; the composer stays visible. */}
          <div className="relative min-w-0">
            <div ref={listRef} onScroll={onChatScroll} role="log" aria-label="Chat messages" aria-live={isStreaming ? "off" : "polite"}
              tabIndex={0}
              className={`${showQuickActions ? "min-h-28" : "min-h-[min(38dvh,280px)]"} max-h-[min(58dvh,680px)] min-w-0 overflow-y-auto overscroll-contain px-3 py-3 flex flex-col gap-5 sm:px-5 sm:py-5 [scrollbar-width:thin] [scrollbar-color:#334155_transparent]`}>
              {messages.map((msg, i) => (
                <MessageBubble key={msg.id} message={inApp && msg.id==="ttxf-welcome"
                  ? {...msg, parts:[{type:"text",text:"What are you studying today? I can explain a topic, quiz you or help you plan your revision."}]}
                  : msg as UIMessage}
                  pending={isStreaming && i === messages.length - 1 && msg.role === "assistant"} />
              ))}
              {isStreaming && (messages[messages.length-1]?.role !== "assistant" || !getMsgText(messages[messages.length-1]).trim()) && <TypingDots />}
            </div>
            {showLatest && <button type="button" onClick={scrollLatest}
              className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 rounded-full border border-cyan-400/25 bg-[#0c202d] px-3 py-2 text-xs font-semibold text-cyan-200 shadow-lg">
              <ArrowDown aria-hidden="true" className="h-4 w-4"/> Latest
            </button>}
          </div>

          {showUniBixLink && !inApp && <div className="border-t border-white/10 px-3 py-1 sm:px-5">
            <AppLink className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-cyan-200"/>
          </div>}

          {/* Quick actions — visible only on fresh load */}
          {showQuickActions && (
            <div className="px-3 py-3 border-t border-white/5 bg-white/[0.015] sm:px-5">
              <p className="text-[11px] text-slate-500 uppercase tracking-widest mb-3 font-semibold">
                Quick questions
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(inApp?[
                  {...QUICK_ACTIONS[0],label:"Help me understand a difficult topic"},
                  {...QUICK_ACTIONS[3],label:"Quiz me one question at a time"},
                  {...QUICK_ACTIONS[2],label:"Plan my revision for this week"}
                ]:QUICK_ACTIONS).map((action) => (
                  <button
                    key={action.label}
                    type="button"
                    onClick={() => handleQuickAction(action.label)}
                    disabled={isStreaming}
                    className={`flex items-center gap-2.5 border rounded-xl px-3 py-2.5 text-left text-xs text-slate-300 hover:text-white transition-all cursor-pointer disabled:opacity-40 group ${action.bg}`}
                  >
                    <action.icon className={`w-3.5 h-3.5 shrink-0 ${action.color}`} />
                    <span className="leading-snug">{action.label}</span>
                    <ChevronRight className="w-3 h-3 text-slate-500 group-hover:text-slate-300 ml-auto shrink-0 transition-colors" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input area */}
          <div className="min-w-0 p-2.5 border-t border-white/8 sm:p-4">
            {chatNotice&&<p role="status" className="mb-3 rounded-xl border border-cyan-300/20 bg-cyan-400/10 p-3 text-sm text-cyan-100">{chatNotice}</p>}
            <div className="flex min-w-0 items-end gap-1.5 bg-white/4 border border-white/8 focus-within:border-cyan-400/40 rounded-2xl px-2 py-2 transition-colors sm:gap-2.5 sm:px-3">
              <textarea
                ref={textareaRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={inApp && !isTranscribing && !isRecording ? "Ask about your course…" : isTranscribing ? "Transcribing..." : isRecording ? "Listening..." : "Ask me anything — FUOYE, accommodation, courses, or just talk..."}
                rows={1}
                disabled={isStreaming || isTranscribing}
                aria-label="Ask TobixAI"
                className="min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-1 py-2 text-base text-white placeholder-slate-400 focus:outline-none leading-relaxed disabled:opacity-50"
                style={{ minHeight: "44px", maxHeight: "120px" }}
              />
              {/* Voice input button */}
              <button
                type="button"
                onClick={handleVoiceButton}
                disabled={isStreaming || isTranscribing}
                aria-label={isRecording ? "Stop recording" : "Start voice input"}
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                  isRecording
                    ? "bg-red-500 hover:bg-red-400 text-white animate-pulse shadow-[0_0_20px_rgba(239,68,68,0.4)]"
                    : isTranscribing
                    ? "bg-white/10 text-slate-400"
                    : "bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-white"
                }`}
              >
                {isTranscribing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isRecording ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>
              {/* Send button */}
              <button
                type="button"
                onClick={handleSend}
                disabled={!inputValue.trim() || isStreaming || isTranscribing}
                aria-label="Send message"
                className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 disabled:from-white/10 disabled:to-white/10 disabled:text-slate-500 text-white flex items-center justify-center shrink-0 transition-all shadow-[0_4px_14px_rgba(6,182,212,0.3)] disabled:shadow-none cursor-pointer"
              >
                {isStreaming ? (
                  <span className="w-3 h-3 rounded-full border-2 border-slate-400 border-t-transparent animate-spin" />
                ) : (
                  <ArrowUp className="w-4 h-4" />
                )}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-2 text-center">
              TobixAI may make mistakes. Check important information.<span className="hidden sm:inline"> &middot; Shift + Enter for a new line.</span>
            </p>
          </div>
        </div>

        {!inApp && <>
        {/* ── Navigate section ───────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="group flex items-center gap-2 bg-white/3 hover:bg-white/6 border border-white/8 hover:border-cyan-400/25 rounded-2xl px-3 py-3 transition-all"
            >
              <link.icon className="w-4 h-4 text-cyan-400/70 group-hover:text-cyan-400 shrink-0 transition-colors" />
              <span className="text-xs text-slate-400 group-hover:text-white transition-colors font-medium leading-tight">
                {link.label}
              </span>
            </Link>
          ))}
        </div>

        {/* ── What TTXF knows ──────────────────────────────────────────────── */}
        <div className="bg-[#0a1628]/60 border border-white/6 rounded-3xl p-5">
          <p className="text-[11px] text-slate-500 uppercase tracking-widest mb-4 font-semibold">
            What TTXF knows about
          </p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: MapPin, color: "text-cyan-400", bg: "bg-cyan-400/8 border-cyan-400/15", title: "FUOYE Campus", desc: "Admin office, faculty locations, VC, portal, campus life" },
              { icon: GraduationCap, color: "text-sky-400", bg: "bg-sky-400/8 border-sky-400/15", title: "Admission & JAMB", desc: "Cut-off marks, screening points, how to apply, change of institution" },
              { icon: Home, color: "text-teal-400", bg: "bg-teal-400/8 border-teal-400/15", title: "Accommodation", desc: "Rooms near FUOYE, pricing, roommate finder, escrow payments" },
              { icon: Zap, color: "text-amber-400", bg: "bg-amber-400/8 border-amber-400/15", title: "Tobix Courses", desc: "Web dev, React, Next.js, digital marketing, Google Ads" },
              { icon: MessageCircle, color: "text-violet-400", bg: "bg-violet-400/8 border-violet-400/15", title: "FrixTalk & Wellness", desc: "Mental wellness, emotional support, feel lighter" },
              { icon: Heart, color: "text-rose-400", bg: "bg-rose-400/8 border-rose-400/15", title: "Guidance & Hope", desc: "Career advice, student struggles, encouragement — heart to heart" },
            ].map((item) => (
              <div key={item.title} className={`border rounded-2xl p-3.5 ${item.bg}`}>
                <item.icon className={`w-5 h-5 ${item.color} mb-2`} />
                <p className={`text-xs font-semibold ${item.color} mb-1`}>{item.title}</p>
                <p className="text-[11px] text-slate-500 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── FrixTalk partnership callout ─────────────────────────────────── */}
        <div className="bg-gradient-to-br from-violet-500/8 to-purple-500/5 border border-violet-400/20 rounded-3xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-violet-500/15 border border-violet-400/25 flex items-center justify-center shrink-0">
            <Heart className="w-5 h-5 text-violet-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-violet-200 mb-0.5">Powered by FrixTalk</p>
            <p className="text-xs text-violet-300/60 leading-relaxed">
              TTXF is partnered with FrixTalk — a mental wellness platform that helps you pour your heart out and feel lighter. Talk about anything.
            </p>
          </div>
          <a
            href="https://frixtalk.space"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 text-xs text-violet-400 hover:text-violet-300 font-semibold flex items-center gap-1 transition-colors"
          >
            Visit
            <ChevronRight className="w-3 h-3" />
          </a>
        </div>

        {/* ── Footer ────────────────────────────────────────────────────────── */}
        <div className="text-center pb-4 space-y-1">
          <p className="text-xs text-slate-600">
            <span className="text-cyan-500 font-semibold">TTXF</span> is part of{" "}
            <span className="text-slate-400 font-medium">Tobix Technology</span> &middot; built by{" "}
            <span className="text-cyan-500 font-semibold">Ikeh Dominion</span>
          </p>
          <p className="text-xs text-slate-700">support@tobixfuoye.com.ng &middot; tobixfuoye.com.ng</p>
        </div>
        </>}
      </div>
    </div>
  )
}
