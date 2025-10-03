"use client"

import { useState, useEffect, type ReactNode } from "react"
import { CourseAIAssistant } from "./course-ai-assistant"

interface CourseContentWithAIProps {
  children: ReactNode
}

export function CourseContentWithAI({ children }: CourseContentWithAIProps) {
  const [selectedText, setSelectedText] = useState("")
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [showAI, setShowAI] = useState(false)

  useEffect(() => {
    const handleTextSelection = () => {
      const selection = window.getSelection()
      const text = selection?.toString().trim()

      if (text && text.length > 10 && text.length < 500) {
        const range = selection?.getRangeAt(0)
        const rect = range?.getBoundingClientRect()

        if (rect) {
          setSelectedText(text)
          setPosition({ x: rect.left, y: rect.bottom })
          setShowAI(true)
        }
      }
    }

    document.addEventListener("mouseup", handleTextSelection)

    return () => {
      document.removeEventListener("mouseup", handleTextSelection)
    }
  }, [])

  return (
    <>
      {children}
      {showAI && (
        <CourseAIAssistant
          selectedText={selectedText}
          position={position}
          onClose={() => {
            setShowAI(false)
            setSelectedText("")
          }}
        />
      )}
    </>
  )
}
