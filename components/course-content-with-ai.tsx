"use client"

import type React from "react"
import { useState } from "react"
import { AICourseAssistant } from "@/components/ai-course-assistant"

interface CourseContentWithAIProps {
  children: React.ReactNode
}

export function CourseContentWithAI({ children }: CourseContentWithAIProps) {
  const [selectedText, setSelectedText] = useState<string | null>(null)
  const [showAssistant, setShowAssistant] = useState(false)

  const handleTextSelection = () => {
    const selection = window.getSelection()
    if (selection) {
      const text = selection.toString().trim()
      if (text) {
        setSelectedText(text)
        setShowAssistant(true)
      } else {
        setSelectedText(null)
        setShowAssistant(false)
      }
    }
  }

  const handleCloseAssistant = () => {
    setShowAssistant(false)
    setSelectedText(null)
    if (window.getSelection()) {
      window.getSelection()!.empty()
    }
  }

  return (
    <div onMouseUp={handleTextSelection} style={{ userSelect: "text" }}>
      {children}
      {showAssistant && selectedText && (
        <AICourseAssistant selectedText={selectedText} onClose={handleCloseAssistant} />
      )}
    </div>
  )
}
