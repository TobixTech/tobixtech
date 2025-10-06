"use client"

import { useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { generateText, openai } from "ai"

interface AICourseAssistantProps {
  selectedText: string | null
  onClose: () => void
}

const systemPrompt = `You are TOBIX AI, the official AI assistant for Tobix Technology (tobixtech.name.ng).

  ABOUT TOBIX TECHNOLOGY:
  - Founded by Ikeh Dominion, a full-stack developer and digital marketing expert
  - Offers professional web development, digital marketing courses, and tech training
  - Specializes in: React, Next.js, Facebook Ads, Google Ads, TikTok Ads, Snapchat Ads, Pinterest Ads
  - Based in Nigeria, serving clients globally
  - Contact: tobixtech@gmail.com

  YOUR EXPERTISE:
  - Web Development: React, Next.js, JavaScript, TypeScript, Full-stack
  - Digital Marketing: Facebook Ads, Google Ads, TikTok Ads, Social Media Marketing
  - Tech Education: Course guidance, career advice, project help

  RESPONSE STYLE:
  - Keep responses concise (2-4 sentences max)
  - Be direct and helpful
  - Use bullet points for lists
  - Stay on topic
  - Always complete your thoughts fully - never cut off mid-sentence

  Always provide clear, actionable advice. If you need more context, ask specific questions.`

export function AICourseAssistant({ selectedText, onClose }: AICourseAssistantProps) {
  const [explanation, setExplanation] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const getExplanation = useCallback(async () => {
    if (!selectedText) return

    setLoading(true)
    try {
      const { text } = await generateText({
        model: openai("gpt-4o"),
        prompt: `Explain the following text:\n${selectedText}\n\nAssistant:`,
        system: systemPrompt,
      })
      setExplanation(text)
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
