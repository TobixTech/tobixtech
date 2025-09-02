"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, XCircle, Award, RotateCcw } from "lucide-react"
import { CertificateGenerator } from "@/components/certificate-generator"

interface Question {
  id: number
  question: string
  options: string[]
  correctAnswer: number
  explanation: string
}

interface FinalSurveyProps {
  courseTitle: string
  questions: Question[]
  onComplete?: (passed: boolean, score: number) => void
}

export function FinalSurvey({ courseTitle, questions, onComplete }: FinalSurveyProps) {
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [answers, setAnswers] = useState<number[]>([])
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [showResults, setShowResults] = useState(false)
  const [showCertificate, setShowCertificate] = useState(false)
  const [surveyStarted, setSurveyStarted] = useState(false)

  const handleAnswerSelect = (answerIndex: number) => {
    setSelectedAnswer(answerIndex)
  }

  const handleNextQuestion = () => {
    if (selectedAnswer === null) return

    const newAnswers = [...answers]
    newAnswers[currentQuestion] = selectedAnswer

    setAnswers(newAnswers)
    setSelectedAnswer(null)

    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1)
    } else {
      // Survey completed, show results
      setShowResults(true)
    }
  }

  const calculateScore = () => {
    const correctAnswers = answers.filter((answer, index) => answer === questions[index].correctAnswer).length
    return Math.round((correctAnswers / questions.length) * 100)
  }

  const isPassed = () => {
    return calculateScore() >= 70
  }

  const handleRetry = () => {
    setCurrentQuestion(0)
    setAnswers([])
    setSelectedAnswer(null)
    setShowResults(false)
    setShowCertificate(false)
    setSurveyStarted(true)
  }

  const handleGenerateCertificate = () => {
    setShowCertificate(true)
    onComplete?.(isPassed(), calculateScore())
  }

  if (showCertificate) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <CertificateGenerator
          certificateData={{
            studentName: "Student Name", // This would come from user data
            courseName: courseTitle,
            completionDate: new Date().toLocaleDateString(),
            instructorName: "TobixTech Instructor",
            grade: `${calculateScore()}%`,
            certificateId: `CERT-${Date.now()}`,
          }}
        />
        <div className="mt-6 text-center">
          <Button onClick={() => setShowCertificate(false)} variant="outline">
            Back to Results
          </Button>
        </div>
      </div>
    )
  }

  if (showResults) {
    const score = calculateScore()
    const passed = isPassed()

    return (
      <div className="max-w-4xl mx-auto p-6">
        <Card className="mb-6">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4">
              {passed ? (
                <CheckCircle className="w-16 h-16 text-green-500" />
              ) : (
                <XCircle className="w-16 h-16 text-red-500" />
              )}
            </div>
            <CardTitle className="text-2xl">{passed ? "Congratulations! 🎉" : "Keep Learning! 📚"}</CardTitle>
            <CardDescription>
              You scored {score}% on the {courseTitle} final assessment
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center mb-6">
              <div className="text-4xl font-bold mb-2 text-primary">{score}%</div>
              <Progress value={score} className="w-full max-w-md mx-auto mb-4" />
              <p className="text-muted-foreground">
                {passed
                  ? "You've successfully completed the course! You can now generate your certificate."
                  : "You need 70% or higher to pass. Don't worry, you can retake the assessment."}
              </p>
            </div>

            <div className="space-y-4 mb-6">
              <h3 className="text-lg font-semibold">Review Your Answers:</h3>
              {questions.map((question, index) => {
                const userAnswer = answers[index]
                const isCorrect = userAnswer === question.correctAnswer

                return (
                  <Card
                    key={question.id}
                    className={`border-l-4 ${isCorrect ? "border-l-green-500" : "border-l-red-500"}`}
                  >
                    <CardContent className="pt-4">
                      <div className="flex items-start space-x-3">
                        {isCorrect ? (
                          <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-500 mt-0.5" />
                        )}
                        <div className="flex-1">
                          <p className="font-medium mb-2">{question.question}</p>
                          <p className="text-sm text-muted-foreground mb-1">
                            Your answer: {question.options[userAnswer]}
                          </p>
                          {!isCorrect && (
                            <p className="text-sm text-green-600 mb-2">
                              Correct answer: {question.options[question.correctAnswer]}
                            </p>
                          )}
                          <p className="text-sm text-muted-foreground italic">{question.explanation}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            <div className="flex justify-center space-x-4">
              {passed ? (
                <Button onClick={handleGenerateCertificate} className="bg-green-600 hover:bg-green-700">
                  <Award className="w-4 h-4 mr-2" />
                  Generate Certificate
                </Button>
              ) : (
                <Button onClick={handleRetry} variant="outline">
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Retake Assessment
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!surveyStarted) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Final Assessment</CardTitle>
            <CardDescription>Complete this assessment to earn your certificate for {courseTitle}</CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <div className="mb-6">
              <Award className="w-16 h-16 mx-auto text-primary mb-4" />
              <p className="text-muted-foreground mb-4">
                This assessment contains {questions.length} questions. You need to score 70% or higher to pass and
                receive your certificate.
              </p>
              <ul className="text-sm text-muted-foreground space-y-1 text-left max-w-md mx-auto">
                <li>• Take your time to read each question carefully</li>
                <li>• You can retake the assessment if needed</li>
                <li>• Your certificate will show your final score</li>
                <li>• All questions must be answered to complete</li>
              </ul>
            </div>
            <Button onClick={() => setSurveyStarted(true)} className="w-full max-w-md">
              Start Assessment
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const progress = ((currentQuestion + 1) / questions.length) * 100
  const question = questions[currentQuestion]

  return (
    <div className="max-w-2xl mx-auto p-6">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center mb-4">
            <CardTitle className="text-lg">Final Assessment</CardTitle>
            <span className="text-sm text-muted-foreground">
              Question {currentQuestion + 1} of {questions.length}
            </span>
          </div>
          <Progress value={progress} className="w-full" />
        </CardHeader>
        <CardContent>
          <div className="mb-6">
            <h3 className="text-lg font-medium mb-4">{question.question}</h3>
            <RadioGroup
              value={selectedAnswer?.toString()}
              onValueChange={(value) => handleAnswerSelect(Number.parseInt(value))}
            >
              {question.options.map((option, index) => (
                <div
                  key={index}
                  className="flex items-center space-x-2 p-3 rounded-lg hover:bg-accent transition-colors"
                >
                  <RadioGroupItem value={index.toString()} id={`option-${index}`} />
                  <Label htmlFor={`option-${index}`} className="flex-1 cursor-pointer">
                    {option}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div className="flex justify-between">
            <Button
              variant="outline"
              onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
              disabled={currentQuestion === 0}
            >
              Previous
            </Button>
            <Button onClick={handleNextQuestion} disabled={selectedAnswer === null}>
              {currentQuestion === questions.length - 1 ? "Complete Assessment" : "Next Question"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
