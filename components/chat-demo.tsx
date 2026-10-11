"use client"
import { useEffect, useRef, useState } from "react"
import { ShieldCheck } from "lucide-react"

type M = { w: "u" | "a" | "l"; t: string }
// DEMO CONTENT: replace with real examples when you have them
const script: M[] = [
  { w: "u", t: "Can you get this down to ₦150,000?" },
  { w: "a", t: "Checking lister rules… they allow a discount for full-year payment." },
  { w: "a", t: "Offer sent: ₦160,000, paid in full 🤝" },
  { w: "l", t: "Lister accepted ₦160,000." },
  { w: "a", t: "upload your image for verification."},
  { w: "u", t: "image sent" },
  { w: "a", t: "image verified" },
  { w: "a", t: "Your booking code is TBX-ABCDD3" },
  { w: "a", t: "You saved ₦20,000. Funds go to escrow until the room is inspected." },
]
const style: Record<M["w"], string> = {
  u: "bg-cyan-400 text-[#080d17] rounded-br-sm self-end",
  a: "bg-white/10 text-gray-100 rounded-bl-sm self-start",
  l: "bg-lime-400/15 text-lime-200 border border-lime-400/30 rounded-bl-sm self-start",
}

export function ChatDemo() {
  const [shown, setShown] = useState<M[]>([])
  const [typing, setTyping] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let dead = false
    const sl = (ms: number) => new Promise((r) => setTimeout(r, ms))
    ;(async () => {
      while (!dead) {
        setShown([])
        for (const m of script) {
          await sl(900); if (dead) return
          if (m.w !== "u") { setTyping(true); await sl(1100); if (dead) return; setTyping(false) }
          setShown((s) => [...s, m])
        }
        await sl(4500)
      }
    })()
    return () => { dead = true }
  }, [])

  useEffect(() => { box.current?.scrollTo({ top: 9999, behavior: "smooth" }) }, [shown, typing])

  return (
    <div className="relative">
      <div className="absolute -inset-4 bg-gradient-to-tr from-cyan-500/25 to-lime-400/15 blur-3xl rounded-[3rem] pointer-events-none" />
      <div className="relative rounded-3xl border border-white/10 bg-[#0c1525]/80 backdrop-blur-xl p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-400 to-indigo-500 grid place-items-center font-bold text-[#080d17] text-sm">AI</div>
            <div>
              <p className="text-sm font-semibold text-white">TobixAI Negotiator</p>
              <p className="text-xs text-lime-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-lime-400 animate-pulse" />online</p>
            </div>
          </div>
          <span className="text-[10px] uppercase tracking-widest text-gray-500">Demo</span>
        </div>
        <div className="rounded-2xl bg-white/5 border border-white/10 p-3 flex gap-3">
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-slate-700 to-slate-900 grid place-items-center text-2xl">🏠</div>
          <div className="flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold text-white">Self-contain, near campus</p>
              <span className="text-[10px] bg-lime-400/15 text-lime-300 px-2 py-0.5 rounded-full shrink-0">Verified</span>
            </div>
            <p className="text-sm font-bold text-cyan-300 mt-1">₦180,000<span className="text-gray-500 font-normal text-xs"> /year · sample</span></p>
          </div>
        </div>
        <div ref={box} className="flex flex-col gap-2.5 h-[230px] overflow-y-auto text-sm pr-1">
          {shown.map((m, i) => (
            <div key={i} className={`max-w-[85%] px-3.5 py-2 rounded-2xl animate-[pop-in_.4s_ease_both] ${style[m.w]}`}>{m.t}</div>
          ))}
          {typing && (
            <div className="self-start bg-white/10 rounded-2xl px-3.5 py-3 flex gap-1">
              {[0, 1, 2].map((d) => <span key={d} style={{ animationDelay: `${d * 0.15}s` }} className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-[blink_1s_infinite]" />)}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-400 bg-white/5 rounded-xl px-3 py-2.5">
          <ShieldCheck className="h-4 w-4 text-cyan-400 shrink-0" />Payment is held in escrow until the room is inspected
        </div>
      </div>
    </div>
  )
}
