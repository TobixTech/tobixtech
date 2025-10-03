"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Sparkles, X, Loader2, Copy, Check } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"

interface CourseAIAssistantProps {
  selectedText: string
  position: { x: number; y: number }
  onClose: () => void
}

export function CourseAIAssistant({ selectedText, position, onClose }: CourseAIAssistantProps) {
  const [explanation, setExplanation] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (selectedText) {
      getExplanation()
    }
  }, [selectedText])

  const getExplanation = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/course-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: selectedText,
        }),
      })

      const data = await response.json()
      setExplanation(data.explanation || "I couldn't generate an explanation. Please try again.")
    } catch (error) {
      console.error("Error getting explanation:", error)
      setExplanation("Sorry, I encountered an error. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(explanation)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: -10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: -10 }}
        transition={{ duration: 0.2 }}
        className="fixed z-50"
        style={{
          left: Math.min(position.x, window.innerWidth - 400),
          top: Math.min(position.y + 20, window.innerHeight - 400),
        }}
      >
        <Card ref={cardRef} className="w-96 shadow-2xl border-cyan-200 dark:border-cyan-800 bg-white dark:bg-slate-900">
          <CardHeader className="pb-3 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-t-lg">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                Tobix AI Course Assistant
              </CardTitle>
              <Button variant="ghost" size="icon" onClick={onClose} className="h-6 w-6 text-white hover:bg-white/20">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="mb-3">
              <p className="text-sm font-medium text-muted-foreground mb-2">You selected:</p>
              <p className="text-sm bg-cyan-50 dark:bg-cyan-900/20 p-2 rounded italic border-l-4 border-cyan-500">
                "{selectedText}"
              </p>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-foreground">AI Explanation:</p>
                {!isLoading && explanation && (
                  <Button variant="ghost" size="sm" onClick={handleCopy} className="h-7 text-xs" disabled={copied}>
                    {copied ? (
                      <>
                        <Check className="h-3 w-3 mr-1" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3 mr-1" />
                        Copy
                      </>
                    )}
                  </Button>
                )}
              </div>

              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-cyan-500" />
                  <span className="ml-2 text-sm text-muted-foreground">Tobix AI is thinking...</span>
                </div>
              ) : (
                <div className="bg-gradient-to-br from-slate-50 to-cyan-50 dark:from-slate-800 dark:to-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                  <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{explanation}</p>
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700">
              <p className="text-xs text-muted-foreground text-center">
                💡 Highlight any text in the course to get instant AI explanations
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </AnimatePresence>
  )
}
