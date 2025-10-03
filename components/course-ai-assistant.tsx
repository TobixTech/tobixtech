"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Loader2, Copy, Check, Sparkles } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface CourseAIAssistantProps {
  selectedText: string
  onClose: () => void
  position: { x: number; y: number }
}

export function CourseAIAssistant({ selectedText, onClose, position }: CourseAIAssistantProps) {
  const [explanation, setExplanation] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()

  const handleExplain = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/course-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: selectedText }),
      })

      const data = await response.json()
      setExplanation(data.explanation)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to get explanation. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(explanation)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast({
      title: "Copied!",
      description: "Explanation copied to clipboard.",
    })
  }

  return (
    <Card
      className="fixed z-50 w-96 shadow-2xl border-2 border-cyan-200 dark:border-cyan-800 animate-in fade-in slide-in-from-bottom-4"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
      }}
    >
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-cyan-500" />
          Tobix AI Course Assistant
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-sm bg-muted p-3 rounded-md">
          <p className="font-medium mb-1">Selected Text:</p>
          <p className="text-muted-foreground italic">"{selectedText.substring(0, 100)}..."</p>
        </div>

        {!explanation && !isLoading && (
          <Button onClick={handleExplain} className="w-full" size="sm">
            <Sparkles className="mr-2 h-4 w-4" />
            Explain This
          </Button>
        )}

        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-cyan-500" />
            <span className="ml-2 text-sm text-muted-foreground">Getting explanation...</span>
          </div>
        )}

        {explanation && !isLoading && (
          <div className="space-y-3">
            <div className="text-sm bg-gradient-to-br from-cyan-50 to-blue-50 dark:from-cyan-900/20 dark:to-blue-900/20 p-4 rounded-md border border-cyan-200 dark:border-cyan-800">
              <p className="whitespace-pre-wrap">{explanation}</p>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleCopy} variant="outline" size="sm" className="flex-1 bg-transparent">
                {copied ? (
                  <>
                    <Check className="mr-2 h-4 w-4" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="mr-2 h-4 w-4" />
                    Copy
                  </>
                )}
              </Button>
              <Button onClick={onClose} variant="outline" size="sm" className="flex-1 bg-transparent">
                Close
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
