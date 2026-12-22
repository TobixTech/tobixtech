"use client"

import { useState } from "react"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, Play, ArrowLeft, ArrowRight, Award, Clock, BookOpen, Mail } from "lucide-react"
import Link from "next/link"
import { CertificateGenerator } from "@/components/certificate-generator"

interface CourseModule {
  id: string
  course_id: string
  title: string
  description: string
  content: string
  video_url: string
  order_index: number
  duration_minutes: number
  is_free_preview: boolean
}

interface QuizOption {
  label: string
  value: string
}

interface Quiz {
  id: string
  course_id: string
  module_id: string | null
  question: string
  options: QuizOption[]
  correct_answer: string
  explanation: string
  order_index: number
}

interface Course {
  id: string
  title: string
  slug: string
  description: string
}

interface Props {
  course: Course
  modules: CourseModule[]
  quizzes: Quiz[]
}

function parseMarkdown(text: string) {
  if (!text) return null
  const lines = text.split("\n")
  return lines.map((line, i) => {
    if (line.startsWith("## ")) {
      return (
        <h3 key={i} className="text-lg font-bold text-white mt-6 mb-2">
          {line.slice(3)}
        </h3>
      )
    }
    if (line.startsWith("# ")) {
      return (
        <h2 key={i} className="text-xl font-bold text-cyan-400 mt-8 mb-3">
          {line.slice(2)}
        </h2>
      )
    }
    if (line.startsWith("- ") || line.startsWith("* ")) {
      return (
        <div key={i} className="flex items-start gap-2 my-1">
          <CheckCircle className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <span className="text-slate-300 text-sm">{line.slice(2)}</span>
        </div>
      )
    }
    if (line.trim() === "") return <div key={i} className="h-2" />
    return (
      <p key={i} className="text-slate-300 text-sm leading-relaxed my-1">
        {line}
      </p>
    )
  })
}

export default function CourseContentClient({ course, modules, quizzes }: Props) {
  const [currentModuleIndex, setCurrentModuleIndex] = useState(0)
  const [completedModules, setCompletedModules] = useState<string[]>([])
  const [quizMode, setQuizMode] = useState(false)
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null)
  const [answeredCorrectly, setAnsweredCorrectly] = useState<boolean | null>(null)
  const [showCertificate, setShowCertificate] = useState(false)

  const currentModule = modules[currentModuleIndex]
  const progress = modules.length > 0 ? (completedModules.length / modules.length) * 100 : 0
  const moduleQuizzes = quizzes.filter(
    (q) => q.module_id === currentModule?.id || (!q.module_id && quizzes.indexOf(q) === currentModuleIndex)
  )
  const currentQuiz = moduleQuizzes[0] || null

  function completeModule() {
    if (!completedModules.includes(currentModule.id)) {
      setCompletedModules((prev) => [...prev, currentModule.id])
    }
    if (currentModuleIndex < modules.length - 1) {
      setCurrentModuleIndex((prev) => prev + 1)
      setQuizMode(false)
      setSelectedAnswer(null)
      setAnsweredCorrectly(null)
    } else {
      setShowCertificate(true)
    }
  }

  function handleAnswer(val: string) {
    if (selectedAnswer) return
    setSelectedAnswer(val)
    setAnsweredCorrectly(val === currentQuiz?.correct_answer)
  }

  if (modules.length === 0) {
    return (
      <div className="min-h-screen bg-[#080d17] text-white pt-20 flex items-center justify-center">
        <div className="text-center">
          <BookOpen className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Content Coming Soon</h2>
          <p className="text-slate-400 text-sm mb-6">
            Modules for this course are being prepared. Check back soon.
          </p>
          <Link
            href={`/courses/${course.slug}`}
            className="text-cyan-400 text-sm hover:underline"
          >
            Back to Course
          </Link>
        </div>
      </div>
    )
  }

  if (showCertificate) {
    return (
      <div className="min-h-screen bg-[#080d17] text-white pt-20 px-4">
        <div className="max-w-4xl mx-auto py-12 text-center">
          <Badge className="mb-4 bg-green-500/15 text-green-400 border border-green-500/30">
            Course Completed!
          </Badge>
          <h1 className="text-4xl font-bold mb-4 text-white">Congratulations!</h1>
          <p className="text-slate-400 text-lg mb-8">
            You have successfully completed {course.title}.
          </p>
          <CertificateGenerator />
          <button
            onClick={() => setShowCertificate(false)}
            className="mt-6 text-slate-400 text-sm hover:text-white transition-colors"
          >
            Back to Course
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#080d17] text-white pt-20">
      <div className="max-w-6xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="text-center mb-10">
          <Badge className="mb-3 bg-green-500/15 text-green-400 border border-green-500/30 text-xs">
            Access Granted
          </Badge>
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">{course.title}</h1>
          <p className="text-slate-400 text-sm mb-5">{modules.length} modules · Complete all to earn your certificate</p>

          <div className="max-w-sm mx-auto">
            <div className="flex justify-between text-xs text-slate-400 mb-1.5">
              <span>Progress</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-1.5 bg-slate-800" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Main content */}
          <div className="lg:col-span-2 space-y-6">

            {!quizMode ? (
              // Module Content
              <div className="bg-slate-900/60 border border-slate-700/40 rounded-2xl p-6">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-cyan-400 text-xs font-semibold uppercase tracking-wider">
                    Module {currentModule.order_index}
                  </span>
                  <span className="text-slate-600 text-xs">·</span>
                  <span className="text-slate-500 text-xs flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {currentModule.duration_minutes} min
                  </span>
                </div>
                <h2 className="text-xl font-bold text-white mb-4">{currentModule.title}</h2>

                {currentModule.description && (
                  <p className="text-slate-400 text-sm mb-5 leading-relaxed">{currentModule.description}</p>
                )}

                {/* Video */}
                {currentModule.video_url && (
                  <div className="mb-6 rounded-xl overflow-hidden border border-slate-700/40">
                    <div className="aspect-video">
                      <iframe
                        src={currentModule.video_url.replace("watch?v=", "embed/")}
                        className="w-full h-full"
                        allowFullScreen
                        title={currentModule.title}
                      />
                    </div>
                  </div>
                )}

                {/* Content */}
                {currentModule.content ? (
                  <div className="space-y-1">{parseMarkdown(currentModule.content)}</div>
                ) : (
                  <div className="bg-slate-800/40 rounded-xl p-6 text-center">
                    <Play className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                    <p className="text-slate-500 text-sm">
                      Full content for this module is available after enrollment. Contact support if you need help.
                    </p>
                  </div>
                )}

                {/* Navigation */}
                <div className="flex items-center justify-between pt-6 mt-6 border-t border-slate-800">
                  <button
                    onClick={() => {
                      if (currentModuleIndex > 0) {
                        setCurrentModuleIndex((prev) => prev - 1)
                        setQuizMode(false)
                        setSelectedAnswer(null)
                        setAnsweredCorrectly(null)
                      }
                    }}
                    disabled={currentModuleIndex === 0}
                    className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ArrowLeft className="w-4 h-4" /> Previous
                  </button>

                  <button
                    onClick={() => {
                      if (currentQuiz) {
                        setQuizMode(true)
                      } else {
                        completeModule()
                      }
                    }}
                    className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-5 py-2.5 rounded-xl transition-colors"
                  >
                    {currentQuiz ? "Take Quiz" : currentModuleIndex === modules.length - 1 ? "Complete Course" : "Next Module"}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              // Quiz
              <div className="bg-slate-900/60 border border-slate-700/40 rounded-2xl p-6">
                <div className="mb-1">
                  <span className="text-cyan-400 text-xs font-semibold uppercase tracking-wider">
                    Module {currentModule.order_index} Quiz
                  </span>
                </div>
                <h2 className="text-xl font-bold text-white mb-6">{currentQuiz?.question}</h2>

                <div className="space-y-3">
                  {currentQuiz?.options.map((opt) => {
                    let cls = "border-slate-700/40 text-slate-300 hover:border-cyan-400/40 hover:bg-cyan-400/5"
                    if (selectedAnswer === opt.value) {
                      cls = answeredCorrectly
                        ? "border-green-500 bg-green-500/10 text-green-300"
                        : "border-rose-500 bg-rose-500/10 text-rose-300"
                    } else if (selectedAnswer && opt.value === currentQuiz.correct_answer) {
                      cls = "border-green-500/50 bg-green-500/5 text-green-400"
                    }
                    return (
                      <button
                        key={opt.value}
                        onClick={() => handleAnswer(opt.value)}
                        disabled={!!selectedAnswer}
                        className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all ${cls} ${selectedAnswer ? "cursor-default" : "cursor-pointer"}`}
                      >
                        <span className="font-semibold mr-2">{opt.value.toUpperCase()}.</span>
                        {opt.label}
                      </button>
                    )
                  })}
                </div>

                {selectedAnswer && (
                  <div
                    className={`mt-5 p-4 rounded-xl ${answeredCorrectly ? "bg-green-500/10 border border-green-500/20" : "bg-rose-500/10 border border-rose-500/20"}`}
                  >
                    <p className={`text-sm font-semibold mb-1 ${answeredCorrectly ? "text-green-400" : "text-rose-400"}`}>
                      {answeredCorrectly ? "Correct!" : "Not quite."}
                    </p>
                    {currentQuiz?.explanation && (
                      <p className="text-slate-400 text-xs leading-relaxed">{currentQuiz.explanation}</p>
                    )}
                  </div>
                )}

                {selectedAnswer && (
                  <div className="flex justify-end mt-5">
                    <button
                      onClick={completeModule}
                      className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-5 py-2.5 rounded-xl transition-colors"
                    >
                      {currentModuleIndex === modules.length - 1 ? (
                        <>Complete Course <Award className="w-4 h-4" /></>
                      ) : (
                        <>Next Module <ArrowRight className="w-4 h-4" /></>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-5">
            {/* Progress sidebar */}
            <div className="bg-slate-900/60 border border-slate-700/40 rounded-2xl p-5">
              <h3 className="font-semibold text-white text-sm mb-4">Course Modules</h3>
              <div className="space-y-2">
                {modules.map((mod, i) => (
                  <button
                    key={mod.id}
                    onClick={() => {
                      setCurrentModuleIndex(i)
                      setQuizMode(false)
                      setSelectedAnswer(null)
                      setAnsweredCorrectly(null)
                    }}
                    className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors text-xs ${
                      i === currentModuleIndex
                        ? "bg-cyan-500/10 text-cyan-400 border border-cyan-400/20"
                        : "hover:bg-slate-800/60 text-slate-400"
                    }`}
                  >
                    <div className="shrink-0">
                      {completedModules.includes(mod.id) ? (
                        <CheckCircle className="w-4 h-4 text-green-400" />
                      ) : i === currentModuleIndex ? (
                        <div className="w-4 h-4 rounded-full border-2 border-cyan-400 animate-pulse" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border-2 border-slate-700" />
                      )}
                    </div>
                    <span className="line-clamp-2 leading-tight">{mod.title}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Certificate unlocked */}
            {completedModules.length === modules.length && (
              <div className="bg-gradient-to-br from-yellow-500/10 to-amber-500/10 border border-yellow-500/20 rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-2">
                  <Award className="w-5 h-5 text-yellow-400" />
                  <h3 className="font-semibold text-yellow-400 text-sm">All Modules Done!</h3>
                </div>
                <p className="text-slate-400 text-xs mb-3">You have completed all modules. Get your certificate.</p>
                <button
                  onClick={() => setShowCertificate(true)}
                  className="w-full bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400 border border-yellow-500/30 rounded-xl py-2 text-sm font-medium transition-colors"
                >
                  Get Certificate
                </button>
              </div>
            )}

            {/* Support */}
            <div className="bg-slate-900/60 border border-slate-700/40 rounded-2xl p-5">
              <h3 className="font-semibold text-white text-sm mb-2">Need Help?</h3>
              <p className="text-slate-500 text-xs mb-3">
                Have questions about this course? Reach out to Tobix Tech support.
              </p>
              <a
                href="mailto:support@tobixfuoye.com.ng"
                className="flex items-center justify-center gap-2 w-full bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl py-2 text-sm transition-colors"
              >
                <Mail className="w-4 h-4" /> Contact Support
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
