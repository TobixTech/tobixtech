"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Award, Download, Share2, Calendar } from "lucide-react"

interface CertificateProps {
  studentName: string
  courseName: string
  completionDate: string
  instructorName: string
  courseId: string
}

export function CertificateGenerator({
  studentName,
  courseName,
  completionDate,
  instructorName,
  courseId,
}: CertificateProps) {
  const [isGenerating, setIsGenerating] = useState(false)

  const generatePDF = async () => {
    setIsGenerating(true)

    try {
      // In a real application, you would call an API to generate the PDF
      // For now, we'll simulate the process
      await new Promise((resolve) => setTimeout(resolve, 2000))

      // Create a simple certificate HTML for demonstration
      const certificateHTML = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Certificate of Completion</title>
          <style>
            body {
              font-family: 'Georgia', serif;
              margin: 0;
              padding: 40px;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              min-height: 100vh;
              display: flex;
              align-items: center;
              justify-content: center;
            }
            .certificate {
              background: white;
              padding: 60px;
              border-radius: 20px;
              box-shadow: 0 20px 40px rgba(0,0,0,0.1);
              text-align: center;
              max-width: 800px;
              border: 8px solid #3b82f6;
            }
            .header {
              margin-bottom: 40px;
            }
            .logo {
              font-size: 32px;
              font-weight: bold;
              color: #3b82f6;
              margin-bottom: 20px;
            }
            .title {
              font-size: 48px;
              color: #1e293b;
              margin-bottom: 20px;
              font-weight: bold;
            }
            .subtitle {
              font-size: 24px;
              color: #64748b;
              margin-bottom: 40px;
            }
            .student-name {
              font-size: 36px;
              color: #3b82f6;
              font-weight: bold;
              margin: 30px 0;
              text-decoration: underline;
            }
            .course-name {
              font-size: 28px;
              color: #1e293b;
              margin: 30px 0;
              font-style: italic;
            }
            .completion-text {
              font-size: 18px;
              color: #64748b;
              margin: 20px 0;
            }
            .date {
              font-size: 20px;
              color: #1e293b;
              margin: 20px 0;
            }
            .signature-section {
              margin-top: 60px;
              display: flex;
              justify-content: space-between;
              align-items: center;
            }
            .signature {
              text-align: center;
            }
            .signature-line {
              border-top: 2px solid #1e293b;
              width: 200px;
              margin: 20px auto 10px;
            }
            .instructor-name {
              font-size: 18px;
              font-weight: bold;
              color: #1e293b;
            }
            .instructor-title {
              font-size: 14px;
              color: #64748b;
            }
            .seal {
              width: 100px;
              height: 100px;
              border: 4px solid #3b82f6;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              background: #eff6ff;
              font-size: 12px;
              font-weight: bold;
              color: #3b82f6;
              text-align: center;
            }
          </style>
        </head>
        <body>
          <div class="certificate">
            <div class="header">
              <div class="logo">TobixTech</div>
              <div class="title">Certificate of Completion</div>
              <div class="subtitle">This is to certify that</div>
            </div>
            
            <div class="student-name">${studentName}</div>
            
            <div class="completion-text">has successfully completed the course</div>
            
            <div class="course-name">${courseName}</div>
            
            <div class="completion-text">on</div>
            
            <div class="date">${new Date(completionDate).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}</div>
            
            <div class="signature-section">
              <div class="signature">
                <div class="signature-line"></div>
                <div class="instructor-name">${instructorName}</div>
                <div class="instructor-title">Lead Instructor</div>
              </div>
              
              <div class="seal">
                <div>
                  TOBIX<br>
                  TECH<br>
                  CERTIFIED
                </div>
              </div>
            </div>
          </div>
        </body>
        </html>
      `

      // Create and download the certificate
      const blob = new Blob([certificateHTML], { type: "text/html" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${studentName.replace(/\s+/g, "_")}_${courseName.replace(/\s+/g, "_")}_Certificate.html`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error("Error generating certificate:", error)
    } finally {
      setIsGenerating(false)
    }
  }

  const shareCertificate = () => {
    if (navigator.share) {
      navigator.share({
        title: `Certificate of Completion - ${courseName}`,
        text: `I've completed ${courseName} at Tobix Technology!`,
        url: window.location.href,
      })
    } else {
      // Fallback for browsers that don't support Web Share API
      navigator.clipboard.writeText(window.location.href)
    }
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader className="text-center">
        <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mx-auto mb-4">
          <Award className="h-8 w-8 text-blue-500" />
        </div>
        <CardTitle className="text-2xl">Certificate of Completion</CardTitle>
        <p className="text-gray-600 dark:text-gray-300">Congratulations on completing the course!</p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Certificate Preview */}
        <div className="bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-900/20 p-8 rounded-lg border-4 border-blue-200 dark:border-blue-800">
          <div className="text-center space-y-4">
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">TobixTech</div>
            <div className="text-xl font-semibold">Certificate of Completion</div>
            <div className="text-sm text-gray-600 dark:text-gray-300">This is to certify that</div>
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 underline">{studentName}</div>
            <div className="text-sm text-gray-600 dark:text-gray-300">has successfully completed the course</div>
            <div className="text-lg font-semibold italic">{courseName}</div>
            <div className="flex items-center justify-center space-x-2 text-sm text-gray-600 dark:text-gray-300">
              <Calendar className="h-4 w-4" />
              <span>{new Date(completionDate).toLocaleDateString()}</span>
            </div>
            <div className="pt-4 border-t border-gray-300 dark:border-gray-600">
              <div className="text-sm font-semibold">{instructorName}</div>
              <div className="text-xs text-gray-500">Lead Instructor</div>
            </div>
          </div>
        </div>

        {/* Certificate Details */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Student Name</label>
            <p className="font-semibold">{studentName}</p>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Course</label>
            <p className="font-semibold">{courseName}</p>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Completion Date</label>
            <p className="font-semibold">{new Date(completionDate).toLocaleDateString()}</p>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Certificate ID</label>
            <p className="font-semibold text-xs">
              {courseId}-{Date.now()}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex space-x-4">
          <Button onClick={generatePDF} disabled={isGenerating} className="flex-1">
            <Download className="h-4 w-4 mr-2" />
            {isGenerating ? "Generating..." : "Download Certificate"}
          </Button>
          <Button onClick={shareCertificate} variant="outline" className="flex-1 bg-transparent">
            <Share2 className="h-4 w-4 mr-2" />
            Share
          </Button>
        </div>

        <div className="text-center">
          <Badge variant="secondary" className="text-xs">
            This certificate is digitally verified and can be shared with employers
          </Badge>
        </div>
      </CardContent>
    </Card>
  )
}
