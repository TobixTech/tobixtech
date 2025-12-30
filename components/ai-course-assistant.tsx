"use client"

import { useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

interface AICourseAssistantProps {
  selectedText: string | null
  onClose: () => void
}

export function AICourseAssistant({ selectedText, onClose }: AICourseAssistantProps) {
  const [explanation, setExplanation] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const getExplanation = useCallback(async () => {
    if (!selectedText) return

    setLoading(true)
    try {
      const response = await fetch("/api/ai-explanation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ selectedText }),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      setExplanation(data.explanation)
    } catch (error) {
      console.error("Error generating explanation:", error)
      setExplanation("Failed to generate explanation. Please try again.")
    } finally {
      setLoading(false)
    }
  }, [selectedText])

  return (
    <Card className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md p-4 rounded-lg shadow-xl bg-white dark:bg-gray-800">
      <CardContent className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Tobix AI Explanation</h2>
        {selectedText && <p className="text-sm text-gray-700 dark:text-gray-300">Selected Text: "{selectedText}"</p>}
        {loading ? (
          <p className="text-gray-600 dark:text-gray-400">Loading...</p>
        ) : explanation ? (
          <p className="text-gray-800 dark:text-gray-200">{explanation}</p>
        ) : (
          <Button onClick={getExplanation} className="w-full bg-blue-500 text-white">
            Get Explanation
          </Button>
        )}
        <Button onClick={onClose} variant="secondary" className="w-full">
          Close
        </Button>
      </CardContent>
    </Card>
  )
}
