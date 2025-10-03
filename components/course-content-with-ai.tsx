"use client"

import { useState, useEffect, type ReactNode } from "react"
import { CourseAIAssistant } from "./course-ai-assistant"

interface CourseContentWithAIProps {
  children: ReactNode
}

export function CourseContentWithAI({ children }: CourseContentWithAIProps) {
  const [selectedText, setSelectedText] = useState("")
  const [showAssistant, setShowAssistant] = useState(false)
  const [position, setPosition] = useState({ x: 0, y: 0 })

  useEffect(() => {
    const handleTextSelection = () => {
      const selection = window.getSelection()
      const text = selection?.toString().trim()

      if (text && text.length > 10) {
        const range = selection?.getRangeAt(0)
        const rect = range?.getBoundingClientRect()

        if (rect) {
          setSelectedText(text)
          setPosition({
            x: Math.min(rect.left, window.innerWidth - 400),
            y: rect.bottom + 10,
          })
          setShowAssistant(true)
        }
      }
    }

    document.addEventListener("mouseup", handleTextSelection)
    return () => document.removeEventListener("mouseup", handleTextSelection)
  }, [])

  return (
    <div>
      {children}
      {showAssistant && (
        <CourseAIAssistant selectedText={selectedText} onClose={() => setShowAssistant(false)} position={position} />
      )}
    </div>
  )
}
