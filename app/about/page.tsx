import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Users, Target, Award, BookOpen, TrendingUp, Globe, Heart, Lightbulb, CheckCircle } from "lucide-react"
import Link from "next/link"

const stats = [
  { icon: Users, label: "Students Taught", value: "10,000+" },
  { icon: BookOpen, label: "Courses Created", value: "25+" },
  { icon: Award, label: "Certificates Issued", value: "8,500+" },
  { icon: TrendingUp, label: "Success Rate", value: "94%" },
]

const values = [
  {
    icon: Target,
    title: "Excellence",
    description: "We strive for excellence in everything we do, from course content to student support.",
  },
  {
    icon: Heart,
    title: "Student-Centric",
    description: "Our students are at the heart of everything we do. Their success is our success.",
  },
  {
    icon: Lightbulb,
    title: "Innovation",
    description: "We embrace new technologies and teaching methods to enhance the learning experience.",
  },
  {
    icon: Globe,
    title: "Accessibility",
    description: "Quality education should be accessible to everyone, regardless of background or location.",
  },
]

const team = [
  {
    name: "Sarah Johnson",
    role: "Google Ads Expert",
    bio: "Google Ads certified expert with 8+ years of experience managing $50M+ in ad spend",
    expertise: ["Google Ads", "PPC Strategy", "Conversion Optimization"],
  },
  {
    name: "Mike Chen",
    role: "Facebook Marketing Partner",
    bio: "Facebook Marketing Partner with expertise in scaling e-commerce brands",
    expertise: ["Facebook Ads", "Social Media Marketing", "E-commerce"],
  },
  {
    name: "David Kim",
    role: "Full-Stack Developer",
    bio: "Full-stack developer with 10+ years experience building scalable web applications",
    expertise: ["React", "Next.js", "Node.js", "Database Design"],
  },
  {
    name: "Lisa Wang",
    role: "Senior React Developer",
    bio: "Senior React developer at top tech companies, Next.js contributor",
    expertise: ["React", "TypeScript", "Performance Optimization"],
  },
]

export default function AboutPage() {
  return (
    <div className="container py-12">
      <div className="max-w-4xl mx-auto space-y-12">
        {/* Hero Section */}
        <div className="text-center space-y-6">
          <h1 className="text-4xl md:text-5xl font-bold">About Tobix Technology</h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            We're on a mission to democratize quality education in digital marketing and web development. Our expert-led
            courses have helped thousands of students transform their careers and achieve their goals.
          </p>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <Card key={index} className="text-center">
              <CardContent className="pt-6">
                <stat.icon className="h-8 w-8 text-primary mx-auto mb-3" />
                <div className="text-2xl font-bold mb-1">{stat.value}</div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Mission Section */}
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Our Mission</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-lg">
              At Tobix Technology, we believe that quality education should be accessible to everyone. We're committed
              to providing world-class courses in digital marketing and web development that are practical, up-to-date,
              and designed to help you succeed in today's competitive market.
            </p>
            <p>
              Our courses are created by industry experts who have real-world experience and are passionate about
              sharing their knowledge. We combine theoretical foundations with hands-on practice to ensure our students
              are job-ready upon completion.
            </p>
          </CardContent>
        </Card>

        {/* Values Section */}
        <div className="space-y-6">
          <h2 className="text-3xl font-bold text-center">Our Values</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {values.map((value, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <value.icon className="h-5 w-5 text-primary" />
                    </div>
                    <span>{value.title}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{value.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Team Section */}
        <div className="space-y-6">
          <h2 className="text-3xl font-bold text-center">Meet Our Expert Instructors</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {team.map((member, index) => (
              <Card key={index}>
                <CardHeader>
                  <div className="flex items-start space-x-4">
                    <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                      <span className="text-white font-bold text-xl">
                        {member.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </span>
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-xl">{member.name}</CardTitle>
                      <CardDescription className="text-primary font-medium">{member.role}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-muted-foreground">{member.bio}</p>
                  <div className="flex flex-wrap gap-2">
                    {member.expertise.map((skill, skillIndex) => (
                      <Badge key={skillIndex} variant="secondary">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Why Choose Us Section */}
        <Card className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950">
          <CardHeader>
            <CardTitle className="text-2xl text-center">Why Choose Tobix Technology?</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <CheckCircle className="h-5 w-5 text-green-500 mt-1" />
                  <div>
                    <h4 className="font-semibold">Industry-Relevant Curriculum</h4>
                    <p className="text-sm text-muted-foreground">
                      Our courses are constantly updated to reflect the latest industry trends and best practices.
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <CheckCircle className="h-5 w-5 text-green-500 mt-1" />
                  <div>
                    <h4 className="font-semibold">Hands-On Learning</h4>
                    <p className="text-sm text-muted-foreground">
                      Every course includes practical projects and real-world applications.
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <CheckCircle className="h-5 w-5 text-green-500 mt-1" />
                  <div>
                    <h4 className="font-semibold">Expert Instructors</h4>
                    <p className="text-sm text-muted-foreground">
                      Learn from professionals with years of industry experience.
                    </p>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <CheckCircle className="h-5 w-5 text-green-500 mt-1" />
                  <div>
                    <h4 className="font-semibold">AI-Powered Learning</h4>
                    <p className="text-sm text-muted-foreground">
                      Get personalized assistance and instant answers with our AI tutor.
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <CheckCircle className="h-5 w-5 text-green-500 mt-1" />
                  <div>
                    <h4 className="font-semibold">Lifetime Access</h4>
                    <p className="text-sm text-muted-foreground">
                      Once enrolled, you have lifetime access to course materials and updates.
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <CheckCircle className="h-5 w-5 text-green-500 mt-1" />
                  <div>
                    <h4 className="font-semibold">Certificate of Completion</h4>
                    <p className="text-sm text-muted-foreground">
                      Earn a professional certificate to showcase your new skills.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* CTA Section */}
        <Card className="text-center gradient-bg text-white">
          <CardContent className="p-8">
            <h2 className="text-2xl font-bold mb-4">Ready to Start Your Learning Journey?</h2>
            <p className="text-lg opacity-90 mb-6">
              Join thousands of students who have transformed their careers with our courses.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" variant="secondary">
                <Link href="/courses">
                  <BookOpen className="mr-2 h-5 w-5" />
                  Browse Courses
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                <Link href="/contact">Contact Us</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
