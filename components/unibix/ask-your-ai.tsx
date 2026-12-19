"use client"

import { useRef, useState } from "react"
import { ArrowUpRight, Check, Copy, MessageSquareText, Sparkles } from "lucide-react"

const prompt = "Using https://tobixfuoye.com.ng/ and https://unibix.com.ng/campus/fuoye/ as sources, explain how TobixFuoye and UniBix are related. As a FUOYE student, where can I find CBT practice, study guides and accommodation? Compare using the website with installing UniBix for Android, and link to the public pages you used."
const providers = [
  { name: "ChatGPT", url: "https://chatgpt.com/?q=" + encodeURIComponent(prompt), glyph: "✦" },
  { name: "Claude", url: "https://claude.ai/new", glyph: "✳" },
  { name: "Perplexity", url: "https://www.perplexity.ai/search?q=" + encodeURIComponent(prompt), glyph: "✧" },
  { name: "Gemini", url: "https://gemini.google.com/app", glyph: "✦" },
]

export function AskYourAi() {
  const input = useRef<HTMLTextAreaElement>(null)
  const [feedback, setFeedback] = useState("")
  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt)
      setFeedback("Question copied.")
    } catch {
      input.current?.focus()
      input.current?.select()
      setFeedback("Question selected. Use your browser’s Copy command.")
    }
  }

  return <section id="ask-your-ai" aria-labelledby="ask-your-ai-title" className="grid scroll-mt-24 items-start gap-7 rounded-[2rem] border border-cyan-900/25 bg-[#0e202d] p-5 text-white sm:p-8 lg:grid-cols-2 lg:p-10">
    <div>
      <Sparkles aria-hidden="true" className="mb-3 size-6 text-cyan-300"/>
      <h2 id="ask-your-ai-title" className="text-3xl font-bold tracking-tight sm:text-4xl">Ask your AI about UniBix and TobixFuoye</h2>
      <p className="mt-3 max-w-lg text-slate-300">Compare the Android app and the FUOYE website for CBT practice, study guides and campus life. The question asks your assistant to cite the public pages it uses.</p>
      <div className="mt-5 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
        {providers.map(({name,url,glyph})=><a key={name} href={url} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center gap-2 rounded-full border border-slate-500 bg-[#162d3b] px-3 py-2 text-sm font-semibold hover:border-cyan-300 hover:bg-[#1d3947] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
          <span aria-hidden="true" className="text-lg leading-none text-cyan-200">{glyph}</span><span className="flex-1">Ask {name}</span><ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0 text-slate-300"/>
        </a>)}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-slate-300">If the question doesn’t appear automatically, copy it and paste it into your assistant.</p>
    </div>
    <div className="space-y-3 rounded-[1.5rem] border border-slate-600 bg-[#071720] p-4 sm:p-5">
      <label htmlFor="unibix-ai-question" className="flex items-center gap-2 text-sm font-semibold text-cyan-100"><MessageSquareText aria-hidden="true" className="size-4"/> Suggested question</label>
      <textarea ref={input} id="unibix-ai-question" readOnly value={prompt} rows={7}
        className="w-full resize-y rounded-2xl border border-slate-600 bg-[#173440] px-4 py-3 text-sm leading-relaxed text-white focus-visible:outline-2 focus-visible:outline-cyan-300"/>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={()=>void copy()} className="flex min-h-11 items-center gap-2 rounded-full bg-cyan-200 px-4 text-sm font-bold text-[#08212b] hover:bg-cyan-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
          {feedback==="Question copied."?<Check aria-hidden="true" className="size-4"/>:<Copy aria-hidden="true" className="size-4"/>} Copy question
        </button>
        <p role="status" className="text-xs text-slate-300">{feedback}</p>
      </div>
      <div className="rounded-xl border border-slate-700 p-3 text-sm leading-relaxed text-slate-200">
        <p><strong>Quick answer.</strong> UniBix is the Android app by Tobix Tech. TobixFuoye is its first campus hub and also works in the browser.</p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-cyan-200">
          <a href="https://unibix.com.ng/" className="underline underline-offset-4">UniBix website</a>
          <a href="/exam-practice" className="underline underline-offset-4">FUOYE CBT practice</a>
          <a href="/study-resources" className="underline underline-offset-4">Study resources</a>
        </div>
      </div>
    </div>
  </section>
}
