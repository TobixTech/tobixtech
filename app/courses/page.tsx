import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Clock, Users, Star, BookOpen, Target, TrendingUp, Camera, MessageSquare } from "lucide-react"

const courses = [
  {
    id: "google-ads-mastery",
    title: "Google Ads Complete Mastery",
    description: "Master all Google advertising platforms: Search, Display, YouTube, Shopping, and App campaigns",
    image: "/placeholder.jpg",
    duration: "25 hours",
    students: 2100,
    rating: 4.9,
    price: "$199",
    level: "All Levels",
    category: "Digital Marketing",
    icon: Target,
    features: [
      "Google Search Ads",
      "Google Display Network",
      "YouTube Advertising",
      "Google Shopping Ads",
      "App Campaign Optimization",
      "Performance Max Campaigns",
      "Google Analytics 4 Integration",
    ],
  },
  {
    id: "facebook-ads-pro",
    title: "Facebook Ads Professional",
    description: "Complete Facebook and Instagram advertising course with advanced targeting strategies",
    image: "/placeholder.jpg",
    duration: "18 hours",
    students: 1850,
    rating: 4.8,
    price: "$149",
    level: "All Levels",
    category: "Digital Marketing",
    icon: TrendingUp,
    features: [
      "Facebook Ads Manager",
      "Instagram Advertising",
      "Advanced Audience Targeting",
      "Creative Optimization",
      "Conversion Tracking",
      "Retargeting Strategies",
    ],
  },
  {
    id: "pinterest-ads-pro",
    title: "Pinterest Ads Professional",
    description: "Master Pinterest advertising to drive traffic, increase brand awareness, and boost sales",
    image: "/placeholder.jpg",
    duration: "22 hours",
    students: 850,
    rating: 4.8,
    price: "$149",
    level: "Intermediate",
    category: "Digital Marketing",
    icon: Camera,
    features: [
      "Pinterest Business Account Setup",
      "Pin Design Best Practices",
      "Promoted Pins Strategy",
      "Shopping Ads on Pinterest",
      "Pinterest Analytics",
      "Seasonal Campaign Planning",
    ],
  },
  {
    id: "snapchat-ads-advanced",
    title: "Snapchat Ads Advanced",
    description: "Master Snapchat advertising for reaching younger demographics effectively",
    image: "/placeholder.jpg",
    duration: "24 hours",
    students: 650,
    rating: 4.7,
    price: "$179",
    level: "Advanced",
    category: "Digital Marketing",
    icon: MessageSquare,
    features: [
      "Snapchat Ads Manager",
      "AR Lens Advertising",
      "Story Ads Creation",
      "Audience Targeting",
      "Creative Best Practices",
      "Campaign Optimization",
    ],
  },
  {
    id: "web-development-fundamentals",
    title: "Web Development Fundamentals",
    description: "Master the basics of HTML, CSS, JavaScript, and modern web development practices",
    image: "/placeholder.jpg",
    duration: "20 hours",
    students: 1890,
    rating: 4.8,
    price: "$99",
    level: "Beginner",
    category: "Web Development",
    icon: BookOpen,
    features: ["HTML5 & CSS3", "JavaScript ES6+", "Responsive Design", "Git & GitHub", "Project Portfolio"],
  },
  {
    id: "react-nextjs-bootcamp",
    title: "React & Next.js Bootcamp",
    description: "Build modern web applications with React, Next.js, and TypeScript",
    image: "/placeholder.jpg",
    duration: "30 hours",
    students: 1650,
    rating: 4.9,
    price: "$199",
    level: "Intermediate",
    category: "Web Development",
    icon: BookOpen,
    features: ["React Hooks", "Next.js 14", "TypeScript", "Server Components", "Full-Stack Apps"],
  },
]

export default function CoursesPage() {
  return (
    <div className="min-h-screen pt-16 py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Professional <span className="text-primary">Courses</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto mb-8">
            Master web development and multi-platform digital marketing with our comprehensive, hands-on courses.
          </p>
          <div className="flex flex-wrap justify-center gap-4 mb-8">
            <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">Web Development</Badge>
            <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Google Ads</Badge>
            <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
              Facebook Ads
            </Badge>
            <Badge className="bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200">Pinterest Ads</Badge>
            <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
              Snapchat Ads
            </Badge>
          </div>
        </div>

        {/* Courses Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {courses.map((course) => {
            const IconComponent = course.icon
            return (
              <Card key={course.id} className="card-hover border-0 shadow-lg overflow-hidden group">
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={course.image || "/placeholder.svg"}
                    alt={course.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute top-4 left-4">
                    <Badge
                      className={`${course.category === "Web Development" ? "bg-blue-500" : "bg-green-500"} text-white`}
                    >
                      {course.category}
                    </Badge>
                  </div>
                  <div className="absolute top-4 right-4">
                    <Badge variant="secondary" className="bg-white/90 text-gray-800">
                      {course.level}
                    </Badge>
                  </div>
                </div>

                <CardHeader>
                  <div className="flex items-center space-x-2 mb-2">
                    <IconComponent className="h-5 w-5 text-primary" />
                    <CardTitle className="text-xl group-hover:text-primary transition-colors">{course.title}</CardTitle>
                  </div>
                  <p className="text-muted-foreground text-sm">{course.description}</p>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Course Stats */}
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <div className="flex items-center space-x-1">
                      <Clock className="h-4 w-4" />
                      <span>{course.duration}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Users className="h-4 w-4" />
                      <span>{course.students.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      <span>{course.rating}</span>
                    </div>
                  </div>

                  {/* Features */}
                  <div className="space-y-2">
                    <h4 className="font-semibold text-sm">What you'll learn:</h4>
                    <div className="flex flex-wrap gap-1">
                      {course.features.slice(0, 3).map((feature, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {feature}
                        </Badge>
                      ))}
                      {course.features.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{course.features.length - 3} more
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Price and CTA */}
                  <div className="flex items-center justify-between pt-4 border-t">
                    <div className="text-2xl font-bold text-primary">{course.price}</div>
                    <Button asChild className="btn-hover">
                      <Link href={`/courses/${course.id}`}>View Course</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Bottom CTA */}
        <div className="text-center mt-16">
          <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-700 border-0">
            <CardContent className="p-8">
              <h2 className="text-2xl font-bold mb-4">Ready to Start Your Learning Journey?</h2>
              <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
                Join thousands of students who have transformed their careers with our comprehensive courses. Get
                lifetime access, certificates, and ongoing support.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button asChild size="lg" className="btn-hover">
                  <Link href="/contact">Get Started Today</Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="btn-hover bg-transparent">
                  <Link href="/about">Learn More About Us</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
