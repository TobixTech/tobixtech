"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, Copy, X, Sparkles } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"

interface CourseAIAssistantProps {
  selectedText: string
  position: { x: number; y: number }
  onClose: () => void
}

export function CourseAIAssistant({ selectedText, position, onClose }: CourseAIAssistantProps) {
  const [explanation, setExplanation] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [hasExplained, setHasExplained] = useState(false)

  const getExplanation = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/course-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: selectedText }),
      })

      const data = await response.json()
      setExplanation(data.explanation)
      setHasExplained(true)
    } catch (error) {
      setExplanation("Sorry, I could not generate an explanation. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(explanation)
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 10 }}
        transition={{ duration: 0.2 }}
        style={{
          position: "fixed",
          left: `${position.x}px`,
          top: `${position.y}px`,
          zIndex: 1000,
        }}
        className="max-w-md"
      >
        <Card className="border-2 border-primary/20 shadow-2xl">
          <CardHeader className="pb-3 space-y-0">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Tobix AI
              </CardTitle>
              <Button variant="ghost" size="icon" onClick={onClose} className="h-6 w-6">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="p-3 bg-muted/50 rounded-lg">
              <p className="text-sm italic line-clamp-3">&quot;{selectedText}&quot;</p>
            </div>

            {!hasExplained ? (
              <Button onClick={getExplanation} disabled={isLoading} className="w-full">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Thinking...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Explain This
                  </>
                )}
              </Button>
            ) : (
              <>
                <div className="p-3 bg-background rounded-lg border max-h-64 overflow-y-auto">
                  <p className="text-sm whitespace-pre-wrap">{explanation}</p>
                </div>
                <div className="flex gap-2">
                  <Button onClick={copyToClipboard} variant="outline" size="sm" className="flex-1 bg-transparent">
                    <Copy className="mr-2 h-3 w-3" />
                    Copy
                  </Button>
                  <Button onClick={getExplanation} variant="outline" size="sm" className="flex-1 bg-transparent">
                    <Sparkles className="mr-2 h-3 w-3" />
                    Re-explain
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </AnimatePresence>
  )
}
