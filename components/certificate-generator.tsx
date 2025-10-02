"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Download, Award } from "lucide-react"

interface CertificateData {
  studentName: string
  courseName: string
  completionDate: string
  instructorName: string
}

export function CertificateGenerator({ courseName }: { courseName: string }) {
  const [certificateData, setCertificateData] = useState<CertificateData>({
    studentName: "",
    courseName: courseName,
    completionDate: new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }),
    instructorName: "Ikeh Dominion",
  })

  const [isGenerating, setIsGenerating] = useState(false)

  const generateCertificate = async () => {
    setIsGenerating(true)

    // Simulate certificate generation
    setTimeout(() => {
      // Create a simple certificate HTML
      const certificateHTML = `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body {
              font-family: 'Georgia', serif;
              display: flex;
              justify-content: center;
              align-items: center;
              min-height: 100vh;
              margin: 0;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            }
            .certificate {
              width: 800px;
              padding: 60px;
              background: white;
              border: 20px solid #06b6d4;
              box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            }
            .header {
              text-align: center;
              margin-bottom: 40px;
            }
            .title {
              font-size: 48px;
              color: #06b6d4;
              margin: 20px 0;
              font-weight: bold;
            }
            .subtitle {
              font-size: 24px;
              color: #666;
              margin: 10px 0;
            }
            .content {
              text-align: center;
              margin: 40px 0;
            }
            .student-name {
              font-size: 36px;
              color: #333;
              font-weight: bold;
              margin: 20px 0;
              border-bottom: 3px solid #06b6d4;
              display: inline-block;
              padding-bottom: 10px;
            }
            .course-name {
              font-size: 28px;
              color: #06b6d4;
              margin: 20px 0;
              font-weight: bold;
            }
            .date {
              font-size: 18px;
              color: #666;
              margin: 20px 0;
            }
            .signature {
              margin-top: 60px;
              display: flex;
              justify-content: space-around;
            }
            .sig-line {
              text-align: center;
            }
            .sig-line .line {
              border-top: 2px solid #333;
              width: 200px;
              margin: 10px auto;
            }
          </style>
        </head>
        <body>
          <div class="certificate">
            <div class="header">
              <h1 class="title">Certificate of Completion</h1>
              <p class="subtitle">This is to certify that</p>
            </div>
            <div class="content">
              <div class="student-name">${certificateData.studentName}</div>
              <p class="subtitle">has successfully completed the course</p>
              <div class="course-name">${certificateData.courseName}</div>
              <p class="date">Completed on ${certificateData.completionDate}</p>
            </div>
            <div class="signature">
              <div class="sig-line">
                <div class="line"></div>
                <p>${certificateData.instructorName}</p>
                <p>Instructor</p>
              </div>
              <div class="sig-line">
                <div class="line"></div>
                <p>TobixTech</p>
                <p>Organization</p>
              </div>
            </div>
          </div>
        </body>
        </html>
      `

      // Create a blob and download
      const blob = new Blob([certificateHTML], { type: "text/html" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${certificateData.studentName.replace(/\s+/g, "_")}_Certificate.html`
      a.click()
      URL.revokeObjectURL(url)

      setIsGenerating(false)
    }, 2000)
  }

  return (
    <Card className="border-cyan-200 dark:border-cyan-800">
      <CardHeader>
        <CardTitle className="flex items-center text-cyan-600 dark:text-cyan-400">
          <Award className="h-5 w-5 mr-2" />
          Generate Your Certificate
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="studentName">Your Name</Label>
          <Input
            id="studentName"
            value={certificateData.studentName}
            onChange={(e) => setCertificateData({ ...certificateData, studentName: e.target.value })}
            placeholder="Enter your full name"
            className="border-cyan-200 dark:border-cyan-800 focus:ring-cyan-500"
          />
        </div>

        <Button
          onClick={generateCertificate}
          disabled={!certificateData.studentName || isGenerating}
          className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white"
        >
          {isGenerating ? (
            "Generating..."
          ) : (
            <>
              <Download className="h-4 w-4 mr-2" />
              Generate Certificate
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  )
}
