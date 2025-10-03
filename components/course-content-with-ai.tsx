"use client"

import { useState, useEffect, type ReactNode } from "react"
import { CourseAIAssistant } from "./course-ai-assistant"

interface CourseContentWithAIProps {
  children: ReactNode
}

export function CourseContentWithAI({ children }: CourseContentWithAIProps) {
  const [selectedText, setSelectedText] = useState("")
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [showAssistant, setShowAssistant] = useState(false)

  useEffect(() => {
    const handleSelection = () => {
      const selection = window.getSelection()
      const text = selection?.toString().trim()

      if (text && text.length > 10) {
        const range = selection?.getRangeAt(0)
        const rect = range?.getBoundingClientRect()

        if (rect) {
          setSelectedText(text)
          setPosition({
            x: rect.left + rect.width / 2 - 200,
            y: rect.bottom + window.scrollY + 10,
          })
          setShowAssistant(true)
        }
      }
    }

    document.addEventListener("mouseup", handleSelection)
    return () => document.removeEventListener("mouseup", handleSelection)
  }, [])

  return (
    <>
      {children}
      {showAssistant && (
        <CourseAIAssistant selectedText={selectedText} position={position} onClose={() => setShowAssistant(false)} />
      )}
    </>
  )
}
