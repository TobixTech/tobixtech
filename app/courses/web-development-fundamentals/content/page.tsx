import CertificateGenerator from "@/components/certificate-generator"
import CourseReviews from "@/components/course-reviews"

const certificateData = {
  studentName: "Student Name", // This would come from user session
  courseName: "Web Development Fundamentals",
  completionDate: new Date().toLocaleDateString(),
  certificateId: `CERT-WD-${Date.now()}`,
  instructorName: "Tobix Technology",
  courseHours: 20,
  grade: "A",
}

export default function Page() {
  return (
    <div>
      {/* Existing content here */}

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
        <CourseReviews courseId="web-development-fundamentals" courseName="Web Development Fundamentals" />
      </div>
    </div>
  )
}
