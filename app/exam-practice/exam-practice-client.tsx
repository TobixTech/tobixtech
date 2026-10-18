"use client"

import { useEffect, useState } from "react"
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  LayoutGrid,
  RotateCcw,
} from "lucide-react"

interface Question {
  id: number
  question: string
  options: { key: string; text: string }[]
  subject?: string
}

const SAMPLE_QUESTIONS: Question[] = [
  {
    id: 1,
    subject: "Data Structures & Algorithms",
    question:
      "What is the worst-case time complexity of searching for an element in a balanced Binary Search Tree (AVL tree) with n nodes?",
    options: [
      { key: "A", text: "O(1)" },
      { key: "B", text: "O(log n)" },
      { key: "C", text: "O(n)" },
      { key: "D", text: "O(n log n)" },
    ],
  },
  {
    id: 2,
    subject: "Data Structures & Algorithms",
    question:
      "Which of the following sorting algorithms is NOT an in-place sorting algorithm by default?",
    options: [
      { key: "A", text: "Merge Sort" },
      { key: "B", text: "Quick Sort" },
      { key: "C", text: "Insertion Sort" },
      { key: "D", text: "Heap Sort" },
    ],
  },
]

export default function ExamPracticeClient() {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [flagged, setFlagged] = useState<Set<number>>(new Set())
  const [timeLeft, setTimeLeft] = useState(1800) // 30 minutes in seconds
  const [showMatrix, setShowMatrix] = useState(false)

  const currentQ = SAMPLE_QUESTIONS[currentIndex]
  const totalQuestions = SAMPLE_QUESTIONS.length
  const answeredCount = Object.keys(answers).length
  const progressPercent = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
  }

  const handleSelectOption = (key: string) => {
    setAnswers((prev) => ({ ...prev, [currentIndex]: key }))
  }

  const toggleFlag = () => {
    setFlagged((prev) => {
      const next = new Set(prev)
      if (next.has(currentIndex)) next.delete(currentIndex)
      else next.add(currentIndex)
      return next
    })
  }

  const clearAnswer = () => {
    setAnswers((prev) => {
      const next = { ...prev }
      delete next[currentIndex]
      return next
    })
  }

  // Prevent SWC JSX parser confusion
  const isLowTime = Boolean(timeLeft <= 300)

  return (
    <div className="flex min-h-screen flex-col bg-[#070d17] text-[#e6edf5]">
      {/* 1. TOP STICKY TEST BAR */}
      <header className="sticky top-0 z-30 border-b border-[#1b2738] bg-[#0c1626]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/20 bg-cyan-400/10 text-xs font-bold text-cyan-300">
              CBT
            </span>
            <div>
              <h2 className="text-sm font-semibold text-white">COS 201 Practice Exam</h2>
              <p className="hidden text-[11px] text-[#718198] sm:block">200 Level • {totalQuestions} Questions</p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <div
              className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 font-mono text-sm font-bold tracking-wider ${
                isLowTime
                  ? "animate-pulse border-rose-500/40 bg-rose-500/10 text-rose-300"
                  : "border-[#26374d] bg-[#070d17] text-cyan-300"
              }`}
            >
              <Clock size={16} />
              <span>{formatTime(timeLeft)}</span>
            </div>

            <button
              type="button"
              onClick={() => setShowMatrix(!showMatrix)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#26374d] bg-[#121f33] px-3 py-1.5 text-xs font-medium text-[#a9b8ca] transition hover:border-cyan-400/40 hover:text-white"
            >
              <LayoutGrid size={15} />
              <span className="hidden sm:inline">Palette</span>
            </button>

            <button
              type="button"
              className="rounded-xl bg-cyan-400 px-4 py-1.5 text-xs font-semibold text-[#070d17] transition hover:bg-cyan-300"
            >
              Submit
            </button>
          </div>
        </div>

        <div className="h-1 w-full bg-[#1b2738]">
          <div
            className="h-full bg-cyan-400 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {/* 2. MAIN BODY */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[1fr_280px]">
          <section className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-[#1b2738] pb-4">
                <div className="flex items-center gap-2">
                  <span className="rounded-md border border-cyan-400/20 bg-cyan-400/10 px-2.5 py-1 text-xs font-bold text-cyan-300">
                    Question {currentIndex + 1} of {totalQuestions}
                  </span>
                  {currentQ?.subject && (
                    <span className="hidden text-xs text-[#718198] sm:inline">• {currentQ.subject}</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={toggleFlag}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    flagged.has(currentIndex)
                      ? "border-amber-400/40 bg-amber-400/10 text-amber-300"
                      : "border-[#26374d] text-[#718198] hover:text-white"
                  }`}
                >
                  <Bookmark size={14} className={flagged.has(currentIndex) ? "fill-amber-300" : ""} />
                  <span>{flagged.has(currentIndex) ? "Flagged" : "Flag"}</span>
                </button>
              </div>

              <div className="mt-6">
                <h3 className="text-lg font-medium leading-relaxed text-[#e6edf5] sm:text-xl">
                  {currentQ?.question}
                </h3>
              </div>

              {/* Options */}
              <fieldset className="mt-8 space-y-3.5">
                <legend className="sr-only">Choose an answer</legend>
                {currentQ?.options.map((option) => {
                  const isSelected = answers[currentIndex] === option.key
                  return (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => handleSelectOption(option.key)}
                      className={`group relative flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-150 ${
                        isSelected
                          ? "border-cyan-400 bg-cyan-400/[0.08] ring-1 ring-cyan-400"
                          : "border-[#1b2738] bg-[#0c1626] hover:border-[#26374d] hover:bg-[#101c2e]"
                      }`}
                    >
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-sm font-bold transition-all ${
                          isSelected
                            ? "border-cyan-400 bg-cyan-400 text-[#070d17]"
                            : "border-[#26374d] bg-[#070d17] text-[#a9b8ca] group-hover:border-cyan-400/50 group-hover:text-white"
                        }`}
                      >
                        {option.key}
                      </span>

                      <span
                        className={`text-sm sm:text-base font-normal leading-relaxed ${
                          isSelected ? "font-medium text-white" : "text-[#a9b8ca] group-hover:text-white"
                        }`}
                      >
                        {option.text}
                      </span>

                      {isSelected && (
                        <CheckCircle2 className="ml-auto shrink-0 text-cyan-400" size={18} />
                      )}
                    </button>
                  )
                })}
              </fieldset>

              {answers[currentIndex] && (
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={clearAnswer}
                    className="inline-flex items-center gap-1 text-xs text-[#718198] transition hover:text-cyan-300"
                  >
                    <RotateCcw size={12} /> Clear answer
                  </button>
                </div>
              )}
            </div>

            {/* Navigation buttons */}
            <nav aria-label="Question Navigation" className="mt-12 flex items-center justify-between border-t border-[#1b2738] pt-6">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((prev) => prev - 1)}
                className="inline-flex items-center gap-2 rounded-xl border border-[#26374d] bg-[#0c1626] px-4 py-2.5 text-xs font-semibold text-[#a9b8ca] transition hover:border-cyan-400/40 hover:text-white disabled:pointer-events-none disabled:opacity-30"
              >
                <ArrowLeft size={16} /> Previous
              </button>

              <span className="hidden text-xs text-[#718198] sm:block">
                Press <kbd className="rounded border border-[#26374d] bg-[#070d17] px-1.5 py-0.5 text-[10px]">A-D</kbd> to select
              </span>

              {currentIndex < totalQuestions - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((prev) => prev + 1)}
                  className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-xs font-semibold text-[#070d17] transition hover:bg-cyan-300"
                >
                  Next <ArrowRight size={16} />
                </button>
              ) : (
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-xs font-semibold text-[#070d17] transition hover:bg-emerald-300"
                >
                  Review & Submit
                </button>
              )}
            </nav>
          </section>

          {/* Question overview drawer */}
          <aside
            className={`rounded-2xl border border-[#1b2738] bg-[#0c1626] p-5 lg:block ${
              showMatrix ? "block" : "hidden"
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#1b2738] pb-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#a9b8ca]">Question Overview</h4>
              <span className="text-xs font-semibold text-cyan-300">{answeredCount}/{totalQuestions}</span>
            </div>

            <div className="my-4 grid grid-cols-2 gap-2 text-[11px] text-[#718198]">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-cyan-400" /> Answered
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-400" /> Flagged
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#1b2738]" /> Unanswered
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full border border-cyan-400" /> Current
              </span>
            </div>

            <div className="grid max-h-[340px] grid-cols-5 gap-2 overflow-y-auto pr-1 pt-2">
              {SAMPLE_QUESTIONS.map((_, idx) => {
                const isCurrent = idx === currentIndex
                const isAnswered = answers[idx] !== undefined
                const isFlagged = flagged.has(idx)

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx)
                      setShowMatrix(false)
                    }}
                    className={`relative flex h-9 w-full items-center justify-center rounded-lg text-xs font-semibold transition ${
                      isCurrent
                        ? "bg-cyan-400/20 text-white ring-2 ring-cyan-400"
                        : isAnswered
                        ? "bg-cyan-400 text-[#070d17]"
                        : "border border-[#26374d] bg-[#070d17] text-[#a9b8ca] hover:border-cyan-400/40"
                    }`}
                  >
                    {idx + 1}
                    {isFlagged && (
                      <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-[#0c1626]" />
                    )}
                  </button>
                )
              })}
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}
