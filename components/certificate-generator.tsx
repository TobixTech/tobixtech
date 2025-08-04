"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Award, Download, Share2, Calendar, BookOpen, CheckCircle } from "lucide-react"

interface CertificateData {
  studentName: string
  courseName: string
  completionDate: string
  certificateId: string
  instructorName: string
  courseHours: number
  grade?: string
}

interface CertificateGeneratorProps {
  certificateData: CertificateData
  onDownload?: () => void
  onShare?: () => void
}

export default function CertificateGenerator({ certificateData, onDownload, onShare }: CertificateGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false)

  const handleDownload = async () => {
    setIsGenerating(true)

    // Simulate certificate generation
    await new Promise((resolve) => setTimeout(resolve, 2000))

    // In a real implementation, you would:
    // 1. Generate PDF using libraries like jsPDF or Puppeteer
    // 2. Include proper styling and branding
    // 3. Add security features like digital signatures

    setIsGenerating(false)
    onDownload?.()
  }

  const handleShare = () => {
    // In a real implementation, you would:
    // 1. Generate a shareable link
    // 2. Integrate with social media APIs
    // 3. Create LinkedIn certificate sharing
    onShare?.()
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Certificate Preview */}
      <Card className="mb-8 overflow-hidden">
        <div className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 p-8">
          {/* Certificate Header */}
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <Award className="h-10 w-10 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-200 mb-2">Certificate of Completion</h1>
            <p className="text-gray-600 dark:text-gray-400">Tobix Technology Learning Platform</p>
          </div>

          {/* Certificate Body */}
          <div className="text-center mb-8">
            <p className="text-lg text-gray-700 dark:text-gray-300 mb-4">This is to certify that</p>
            <h2 className="text-4xl font-bold text-gray-800 dark:text-gray-200 mb-6 border-b-2 border-gray-300 dark:border-gray-600 pb-2 inline-block">
              {certificateData.studentName}
            </h2>
            <p className="text-lg text-gray-700 dark:text-gray-300 mb-2">has successfully completed the course</p>
            <h3 className="text-2xl font-semibold text-blue-600 dark:text-blue-400 mb-6">
              {certificateData.courseName}
            </h3>

            {/* Course Details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className="text-center">
                <Calendar className="h-6 w-6 text-gray-500 mx-auto mb-2" />
                <p className="text-sm text-gray-600 dark:text-gray-400">Completion Date</p>
                <p className="font-semibold">{certificateData.completionDate}</p>
              </div>
              <div className="text-center">
                <BookOpen className="h-6 w-6 text-gray-500 mx-auto mb-2" />
                <p className="text-sm text-gray-600 dark:text-gray-400">Course Hours</p>
                <p className="font-semibold">{certificateData.courseHours} hours</p>
              </div>
              <div className="text-center">
                <CheckCircle className="h-6 w-6 text-gray-500 mx-auto mb-2" />
                <p className="text-sm text-gray-600 dark:text-gray-400">Grade</p>
                <p className="font-semibold">{certificateData.grade || "Pass"}</p>
              </div>
            </div>
          </div>

          {/* Certificate Footer */}
          <div className="flex justify-between items-end">
            <div className="text-left">
              <div className="border-t-2 border-gray-400 pt-2 w-48">
                <p className="font-semibold">{certificateData.instructorName}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Course Instructor</p>
              </div>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mb-2">
                <Award className="h-8 w-8 text-blue-500" />
              </div>
              <p className="text-xs text-gray-500">Official Seal</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500 mb-2">Certificate ID</p>
              <p className="font-mono text-sm">{certificateData.certificateId}</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Award className="h-5 w-5" />
            <span>Certificate Actions</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <Button
              onClick={handleDownload}
              disabled={isGenerating}
              className="flex-1 flex items-center justify-center space-x-2"
            >
              <Download className="h-4 w-4" />
              <span>{isGenerating ? "Generating PDF..." : "Download Certificate"}</span>
            </Button>

            <Button
              variant="outline"
              onClick={handleShare}
              className="flex-1 flex items-center justify-center space-x-2 bg-transparent"
            >
              <Share2 className="h-4 w-4" />
              <span>Share on LinkedIn</span>
            </Button>
          </div>

          <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
            <h4 className="font-semibold mb-2 flex items-center space-x-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span>Certificate Features</span>
            </h4>
            <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
              <li>• Unique certificate ID for verification</li>
              <li>• Professional PDF format suitable for printing</li>
              <li>• LinkedIn integration for profile enhancement</li>
              <li>• Permanent record in your learning portfolio</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
