import CertificateGenerator from "@/components/certificate-generator"
import CourseReviews from "@/components/course-reviews"

const certificateData = {
  studentName: "Student Name", // This would come from user session
  courseName: "Meta Facebook Ads Mastery",
  completionDate: new Date().toLocaleDateString(),
  certificateId: `CERT-FB-${Date.now()}`,
  instructorName: "Tobix Technology",
  courseHours: 12,
  grade: "A+",
}

export default function Page() {
  return (
    <div className="container mx-auto px-4">
      {/* Course Content */}
      <div className="mb-12">
        <h1 className="text-3xl font-bold mb-6">Meta Facebook Ads Mastery</h1>
        <p className="text-lg mb-6">
          Welcome to the Meta Facebook Ads Mastery course. Here you will learn everything you need to know about
          creating effective Facebook Ads campaigns.
        </p>
        {/* Add more course content here */}
      </div>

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
        <h2 className="text-2xl font-bold mb-6">Course Reviews</h2>
        <CourseReviews courseId="meta-facebook-ads" courseName="Meta Facebook Ads Mastery" />
      </div>

      {/* Additional Sections */}
      <div className="mb-12">
        <h2 className="text-2xl font-bold mb-6">Additional Resources</h2>
        <p className="text-lg mb-6">Check out our additional resources for more learning materials and support.</p>
        {/* Add more resources here */}
      </div>
    </div>
  )
}
