import { notFound } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Clock,
  Users,
  Star,
  Play,
  CheckCircle,
  Award,
  Target,
  Code,
  Smartphone,
  Globe,
  TrendingUp,
  Lock,
  ArrowRight,
} from "lucide-react"

const courses = {
  "google-ads-mastery": {
    title: "Google Ads Mastery",
    description:
      "Master Google Ads with advanced strategies, campaign optimization, and ROI maximization techniques. Learn Search, Display, Shopping, YouTube, and Performance Max campaigns.",
    duration: "8 weeks",
    level: "Intermediate",
    students: "2,847",
    rating: 4.9,
    price: "$199",
    category: "Digital Marketing",
    icon: Target,
    instructor: "Sarah Johnson",
    instructorBio: "Google Ads certified expert with 8+ years of experience managing $50M+ in ad spend",
    modules: [
      { title: "Google Ads Fundamentals", duration: "2 hours", completed: false },
      { title: "Search Campaign Mastery", duration: "3 hours", completed: false },
      { title: "Display Advertising Strategy", duration: "2.5 hours", completed: false },
      { title: "Shopping Ads Optimization", duration: "2 hours", completed: false },
      { title: "YouTube Ads Creation", duration: "3 hours", completed: false },
      { title: "Performance Max Campaigns", duration: "2.5 hours", completed: false },
      { title: "Analytics & Optimization", duration: "2 hours", completed: false },
      { title: "Advanced Strategies", duration: "3 hours", completed: false },
    ],
    features: [
      "Complete Google Ads certification preparation",
      "Real campaign examples and case studies",
      "Advanced bidding strategies and automation",
      "Landing page optimization techniques",
      "ROI tracking and attribution modeling",
      "Industry-specific campaign strategies",
    ],
    requirements: [
      "Basic understanding of digital marketing",
      "Google account for hands-on practice",
      "Willingness to invest in test campaigns ($50-100 recommended)",
    ],
  },
  "meta-facebook-ads": {
    title: "Facebook Ads Pro",
    description:
      "Professional Facebook and Instagram advertising with advanced targeting, creative strategies, and conversion optimization for maximum ROI.",
    duration: "6 weeks",
    level: "Intermediate",
    students: "1,923",
    rating: 4.8,
    price: "$149",
    category: "Digital Marketing",
    icon: Users,
    instructor: "Mike Chen",
    instructorBio: "Facebook Marketing Partner with expertise in scaling e-commerce brands",
    modules: [
      { title: "Facebook Ads Manager Setup", duration: "1.5 hours", completed: false },
      { title: "Audience Research & Targeting", duration: "2.5 hours", completed: false },
      { title: "Creative Strategy & Testing", duration: "3 hours", completed: false },
      { title: "Campaign Optimization", duration: "2 hours", completed: false },
      { title: "Facebook Pixel & Tracking", duration: "2 hours", completed: false },
      { title: "Scaling Successful Campaigns", duration: "2.5 hours", completed: false },
    ],
    features: [
      "Advanced audience targeting techniques",
      "Creative testing frameworks",
      "Facebook Pixel implementation",
      "iOS 14.5+ privacy updates handling",
      "Scaling strategies for profitable campaigns",
      "Cross-platform Instagram integration",
    ],
    requirements: [
      "Facebook Business Manager account",
      "Basic understanding of social media marketing",
      "Budget for testing campaigns",
    ],
  },
  "pinterest-ads-pro": {
    title: "Pinterest Ads Pro",
    description:
      "Master Pinterest advertising with visual marketing strategies, audience targeting, and campaign optimization for e-commerce and brand awareness.",
    duration: "4 weeks",
    level: "Beginner",
    students: "856",
    rating: 4.7,
    price: "$99",
    category: "Digital Marketing",
    icon: TrendingUp,
    instructor: "Emma Rodriguez",
    instructorBio: "Pinterest marketing specialist helping brands achieve 300%+ ROAS",
    modules: [
      { title: "Pinterest Business Account Setup", duration: "1 hour", completed: false },
      { title: "Visual Content Strategy", duration: "2 hours", completed: false },
      { title: "Pinterest Ads Manager", duration: "2 hours", completed: false },
      { title: "Campaign Optimization", duration: "1.5 hours", completed: false },
    ],
    features: [
      "Pinterest business account optimization",
      "Visual content creation strategies",
      "Shopping ads for e-commerce",
      "Seasonal campaign planning",
      "Pinterest Analytics mastery",
      "Organic + paid integration",
    ],
    requirements: [
      "Pinterest business account",
      "Basic design skills (Canva knowledge helpful)",
      "E-commerce store (optional but recommended)",
    ],
  },
  "snapchat-ads-advanced": {
    title: "Snapchat Ads Advanced",
    description:
      "Advanced Snapchat advertising strategies for Gen Z marketing, AR lenses, story ads, and mobile-first campaign optimization.",
    duration: "5 weeks",
    level: "Advanced",
    students: "634",
    rating: 4.6,
    price: "$129",
    category: "Digital Marketing",
    icon: Smartphone,
    instructor: "Alex Thompson",
    instructorBio: "Gen Z marketing expert specializing in mobile-first advertising strategies",
    modules: [
      { title: "Snapchat Ads Manager Mastery", duration: "1.5 hours", completed: false },
      { title: "Gen Z Marketing Psychology", duration: "2 hours", completed: false },
      { title: "AR Lens Creation", duration: "3 hours", completed: false },
      { title: "Story Ads Optimization", duration: "2 hours", completed: false },
      { title: "Mobile-First Strategies", duration: "2.5 hours", completed: false },
    ],
    features: [
      "AR lens creation and deployment",
      "Gen Z audience targeting",
      "Vertical video optimization",
      "Snap Pixel implementation",
      "Creative best practices",
      "Performance measurement",
    ],
    requirements: [
      "Snapchat Ads Manager access",
      "Understanding of mobile marketing",
      "Creative design experience preferred",
    ],
  },
  "web-development-fundamentals": {
    title: "Web Development Fundamentals",
    description:
      "Learn HTML, CSS, JavaScript and modern web development practices from scratch. Build responsive websites and understand web technologies.",
    duration: "12 weeks",
    level: "Beginner",
    students: "3,456",
    rating: 4.9,
    price: "$299",
    category: "Web Development",
    icon: Globe,
    instructor: "David Kim",
    instructorBio: "Full-stack developer with 10+ years experience building scalable web applications",
    modules: [
      { title: "HTML5 Fundamentals", duration: "3 hours", completed: false },
      { title: "CSS3 & Responsive Design", duration: "4 hours", completed: false },
      { title: "JavaScript Basics", duration: "4 hours", completed: false },
      { title: "DOM Manipulation", duration: "3 hours", completed: false },
      { title: "Modern JavaScript (ES6+)", duration: "4 hours", completed: false },
      { title: "Git & Version Control", duration: "2 hours", completed: false },
      { title: "Web APIs & Fetch", duration: "3 hours", completed: false },
      { title: "Project: Portfolio Website", duration: "5 hours", completed: false },
    ],
    features: [
      "Complete beginner-friendly curriculum",
      "Hands-on coding exercises",
      "Responsive design principles",
      "Modern JavaScript features",
      "Git and GitHub workflow",
      "Portfolio project included",
    ],
    requirements: [
      "Computer with internet connection",
      "Text editor (VS Code recommended)",
      "No prior programming experience needed",
    ],
  },
  "react-nextjs-bootcamp": {
    title: "React & Next.js Bootcamp",
    description:
      "Build modern web applications with React and Next.js. Learn hooks, state management, server-side rendering, and full-stack development.",
    duration: "10 weeks",
    level: "Intermediate",
    students: "2,134",
    rating: 4.8,
    price: "$399",
    category: "Web Development",
    icon: Code,
    instructor: "Lisa Wang",
    instructorBio: "Senior React developer at top tech companies, Next.js contributor",
    modules: [
      { title: "React Fundamentals", duration: "4 hours", completed: false },
      { title: "React Hooks Deep Dive", duration: "3 hours", completed: false },
      { title: "State Management", duration: "3 hours", completed: false },
      { title: "Next.js Introduction", duration: "3 hours", completed: false },
      { title: "Server-Side Rendering", duration: "3 hours", completed: false },
      { title: "API Routes & Backend", duration: "4 hours", completed: false },
      { title: "Database Integration", duration: "3 hours", completed: false },
      { title: "Deployment & Production", duration: "2 hours", completed: false },
      { title: "Final Project", duration: "6 hours", completed: false },
    ],
    features: [
      "Modern React with hooks",
      "Next.js 14 features",
      "TypeScript integration",
      "Full-stack development",
      "Database integration",
      "Production deployment",
    ],
    requirements: ["Solid JavaScript knowledge", "Basic understanding of web development", "Familiarity with HTML/CSS"],
  },
}

export default function CoursePage({ params }: { params: { courseId: string } }) {
  const course = courses[params.courseId as keyof typeof courses]

  if (!course) {
    notFound()
  }

  const completedModules = course.modules.filter((module) => module.completed).length
  const progressPercentage = (completedModules / course.modules.length) * 100

  return (
    <div className="container py-12">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Course Header */}
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Badge variant="secondary">{course.category}</Badge>
                <Badge
                  variant={
                    course.level === "Beginner"
                      ? "default"
                      : course.level === "Intermediate"
                        ? "secondary"
                        : "destructive"
                  }
                >
                  {course.level}
                </Badge>
              </div>

              <h1 className="text-4xl font-bold">{course.title}</h1>
              <p className="text-xl text-muted-foreground">{course.description}</p>

              <div className="flex items-center space-x-6 text-sm text-muted-foreground">
                <div className="flex items-center space-x-1">
                  <Clock className="h-4 w-4" />
                  <span>{course.duration}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Users className="h-4 w-4" />
                  <span>{course.students} students</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  <span>{course.rating} rating</span>
                </div>
              </div>
            </div>

            {/* Course Content Tabs */}
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="curriculum">Curriculum</TabsTrigger>
                <TabsTrigger value="instructor">Instructor</TabsTrigger>
                <TabsTrigger value="reviews">Reviews</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>What You'll Learn</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {course.features.map((feature, index) => (
                        <li key={index} className="flex items-start space-x-2">
                          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Requirements</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {course.requirements.map((requirement, index) => (
                        <li key={index} className="flex items-start space-x-2">
                          <div className="w-2 h-2 bg-muted-foreground rounded-full mt-2 flex-shrink-0" />
                          <span>{requirement}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="curriculum" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Course Curriculum</CardTitle>
                    <CardDescription>
                      {course.modules.length} modules •{" "}
                      {course.modules.reduce((total, module) => total + Number.parseFloat(module.duration), 0)} hours
                      total
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {course.modules.map((module, index) => (
                        <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center space-x-3">
                            {module.completed ? (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            ) : (
                              <div className="w-5 h-5 border-2 rounded-full flex items-center justify-center">
                                {index < 2 ? (
                                  <Play className="h-3 w-3" />
                                ) : (
                                  <Lock className="h-3 w-3 text-muted-foreground" />
                                )}
                              </div>
                            )}
                            <div>
                              <h4 className="font-medium">{module.title}</h4>
                              <p className="text-sm text-muted-foreground">{module.duration}</p>
                            </div>
                          </div>
                          {index < 2 && (
                            <Button variant="ghost" size="sm">
                              Preview
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="instructor" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Meet Your Instructor</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-start space-x-4">
                      <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                        <span className="text-white font-bold text-xl">
                          {course.instructor
                            .split(" ")
                            .map((n) => n[0])
                            .join("")}
                        </span>
                      </div>
                      <div className="space-y-2">
                        <h3 className="text-xl font-semibold">{course.instructor}</h3>
                        <p className="text-muted-foreground">{course.instructorBio}</p>
                        <div className="flex items-center space-x-4 text-sm">
                          <div className="flex items-center space-x-1">
                            <Users className="h-4 w-4" />
                            <span>5,000+ students taught</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                            <span>4.9 instructor rating</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="reviews" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Student Reviews</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {[
                        {
                          name: "John D.",
                          rating: 5,
                          comment:
                            "Excellent course! The instructor explains complex concepts in a very understandable way.",
                        },
                        {
                          name: "Sarah M.",
                          rating: 5,
                          comment: "This course transformed my understanding of the subject. Highly recommended!",
                        },
                        {
                          name: "Mike R.",
                          rating: 4,
                          comment:
                            "Great content and practical examples. Would love to see more advanced topics covered.",
                        },
                      ].map((review, index) => (
                        <div key={index} className="border-b pb-4 last:border-b-0">
                          <div className="flex items-center space-x-2 mb-2">
                            <div className="flex">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`h-4 w-4 ${i < review.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`}
                                />
                              ))}
                            </div>
                            <span className="font-medium">{review.name}</span>
                          </div>
                          <p className="text-muted-foreground">{review.comment}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardContent className="p-6">
                <div className="aspect-video bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 rounded-lg flex items-center justify-center mb-6">
                  <course.icon className="h-16 w-16 text-primary" />
                </div>

                <div className="space-y-4">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-primary mb-2">{course.price}</div>
                    <p className="text-sm text-muted-foreground">One-time payment • Lifetime access</p>
                  </div>

                  <Button asChild className="w-full" size="lg">
                    <Link href={`/courses/${params.courseId}/content`}>
                      Start Learning
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>

                  <div className="space-y-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span>Duration</span>
                      <span className="font-medium">{course.duration}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Level</span>
                      <span className="font-medium">{course.level}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Students</span>
                      <span className="font-medium">{course.students}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Certificate</span>
                      <div className="flex items-center space-x-1">
                        <Award className="h-4 w-4 text-primary" />
                        <span className="font-medium">Yes</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Progress Card (if enrolled) */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Your Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span>Completed</span>
                    <span>
                      {completedModules}/{course.modules.length} modules
                    </span>
                  </div>
                  <Progress value={progressPercentage} className="h-2" />
                  <p className="text-xs text-muted-foreground">
                    {progressPercentage === 0
                      ? "Ready to start your learning journey!"
                      : `${Math.round(progressPercentage)}% complete`}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
