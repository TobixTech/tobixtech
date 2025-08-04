import CertificateGenerator from "@/components/certificate-generator"
import CourseReviews from "@/components/course-reviews"

export default function Page() {
  const certificateData = {
    studentName: "Student Name", // This would come from user session
    courseName: "React & Next.js Bootcamp",
    completionDate: new Date().toLocaleDateString(),
    certificateId: `CERT-RN-${Date.now()}`,
    instructorName: "Tobix Technology",
    courseHours: 25,
    grade: "A+",
  }

  return (
    <div>
      {/* Certificate Section */}
      <div className="mb-12">
        <h2 className="text-2xl font-bold mb-6">Your Certificate</h2>
        <CertificateGenerator
          certificateData={certificateData}
          onDownload={() => console.log("Certificate downloaded")}
          onShare={() => console.log("Certificate shared")}
        />
      </div>

      {/* Reviews Section */}
      <div className="mb-12">
        <CourseReviews courseId="react-nextjs-bootcamp" courseName="React & Next.js Bootcamp" />
      </div>

      {/* rest of code here */}
    </div>
  )
}
