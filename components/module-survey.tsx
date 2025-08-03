"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, X, ArrowLeft, ArrowRight } from "lucide-react"

interface SurveyQuestion {
  question: string
  options: string[]
  correct: number
}

interface Module {
  id: number
  title: string
  survey: SurveyQuestion[]
}

interface ModuleSurveyProps {
  module: Module
  onComplete: (passed: boolean) => void
  onBack: () => void
}

export function ModuleSurvey({ module, onComplete, onBack }: ModuleSurveyProps) {
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>([])
  const [showResults, setShowResults] = useState(false)
  const [score, setScore] = useState(0)

  const handleAnswerSelect = (answerIndex: number) => {
    const newAnswers = [...selectedAnswers]
    newAnswers[currentQuestion] = answerIndex
    setSelectedAnswers(newAnswers)
  }

  const handleNext = () => {
    if (currentQuestion < module.survey.length - 1) {
      setCurrentQuestion((prev) => prev + 1)
    } else {
      // Calculate score and show results
      const correctAnswers = selectedAnswers.reduce((acc, answer, index) => {
        return answer === module.survey[index].correct ? acc + 1 : acc
      }, 0)
      setScore(correctAnswers)
      setShowResults(true)
    }
  }

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion((prev) => prev - 1)
    }
  }

  const handleComplete = () => {
    const passed = score >= Math.ceil(module.survey.length * 0.7) // 70% to pass
    onComplete(passed)
  }

  const currentQ = module.survey[currentQuestion]
  const progress = ((currentQuestion + 1) / module.survey.length) * 100

  if (showResults) {
    const passed = score >= Math.ceil(module.survey.length * 0.7)
    const percentage = Math.round((score / module.survey.length) * 100)

    return (
      <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
        <div className="max-w-2xl mx-auto">
          <Card className="card-hover">
            <CardHeader className="text-center">
              <div className="mb-4">
                {passed ? (
                  <CheckCircle className="h-16 w-16 text-green-500 mx-auto" />
                ) : (
                  <X className="h-16 w-16 text-red-500 mx-auto" />
                )}
              </div>
              <CardTitle className="text-2xl">{passed ? "Congratulations!" : "Keep Learning!"}</CardTitle>
              <Badge variant={passed ? "default" : "destructive"} className="mt-2">
                {percentage}% Score
              </Badge>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              <p className="text-gray-600 dark:text-gray-300">
                You scored {score} out of {module.survey.length} questions correctly.
              </p>

              {passed ? (
                <div className="space-y-4">
                  <p className="text-green-600 dark:text-green-400 font-medium">
                    Great job! You've successfully completed Module {module.id}: {module.title}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">You can now proceed to the next module.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-red-600 dark:text-red-400 font-medium">
                    You need at least 70% to pass. Please review the module content and try again.
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    Don't worry! Learning takes time. Review the material and you'll get it next time.
                  </p>
                </div>
              )}

              <div className="flex justify-center space-x-4 pt-4">
                <Button variant="outline" onClick={onBack} className="btn-hover bg-transparent">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Review Module
                </Button>
                <Button onClick={handleComplete} className="btn-primary btn-hover">
                  {passed ? "Continue to Next Module" : "Try Again"}
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h1 className="text-2xl font-bold">Module {module.id} Quiz</h1>
            <Badge variant="outline">
              Question {currentQuestion + 1} of {module.survey.length}
            </Badge>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-blue-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <Card className="card-hover">
          <CardHeader>
            <CardTitle className="text-lg">{currentQ.question}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {currentQ.options.map((option, index) => (
                <button
                  key={index}
                  onClick={() => handleAnswerSelect(index)}
                  className={`w-full p-4 text-left rounded-lg border-2 transition-all duration-200 ${
                    selectedAnswers[currentQuestion] === index
                      ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                      : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                  }`}
                >
                  <div className="flex items-center">
                    <div
                      className={`w-4 h-4 rounded-full border-2 mr-3 ${
                        selectedAnswers[currentQuestion] === index ? "border-blue-500 bg-blue-500" : "border-gray-300"
                      }`}
                    >
                      {selectedAnswers[currentQuestion] === index && (
                        <div className="w-full h-full rounded-full bg-white scale-50" />
                      )}
                    </div>
                    {option}
                  </div>
                </button>
              ))}
            </div>

            <div className="flex justify-between pt-6 border-t">
              <Button
                variant="outline"
                onClick={handlePrevious}
                disabled={currentQuestion === 0}
                className="btn-hover bg-transparent"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Previous
              </Button>

              <Button
                onClick={handleNext}
                disabled={selectedAnswers[currentQuestion] === undefined}
                className="btn-primary btn-hover"
              >
                {currentQuestion === module.survey.length - 1 ? "Finish Quiz" : "Next Question"}
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
