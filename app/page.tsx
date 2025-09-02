import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowRight, BookOpen, Users, Award, TrendingUp, Play, Star, Target, Zap, Globe, Bot } from "lucide-react"

const featuredCourses = [
  {
    id: "google-ads-mastery",
    title: "Google Ads Mastery",
    description: "Master Google Ads with advanced strategies, campaign optimization, and ROI maximization techniques.",
    image: "/placeholder.svg?height=200&width=300&text=Google+Ads",
    duration: "8 weeks",
    level: "Intermediate",
    students: "2,847",
    rating: 4.9,
    price: "$199",
    features: ["Search Campaigns", "Display Ads", "Shopping Ads", "YouTube Ads", "Performance Max"],
  },
  {
    id: "meta-facebook-ads",
    title: "Facebook Ads Pro",
    description: "Professional Facebook and Instagram advertising with advanced targeting and creative strategies.",
    image: "/placeholder.svg?height=200&width=300&text=Facebook+Ads",
    duration: "6 weeks",
    level: "Intermediate",
    students: "1,923",
    rating: 4.8,
    price: "$149",
    features: ["Campaign Setup", "Audience Targeting", "Creative Testing", "Pixel Implementation", "Analytics"],
  },
  {
    id: "web-development-fundamentals",
    title: "Web Development Fundamentals",
    description: "Learn HTML, CSS, JavaScript and modern web development practices from scratch.",
    image: "/placeholder.svg?height=200&width=300&text=Web+Development",
    duration: "12 weeks",
    level: "Beginner",
    students: "3,456",
    rating: 4.9,
    price: "$299",
    features: ["HTML5 & CSS3", "JavaScript ES6+", "Responsive Design", "Git & GitHub", "Deployment"],
  },
]

const stats = [
  { icon: Users, label: "Students Enrolled", value: "10,000+" },
  { icon: BookOpen, label: "Courses Available", value: "25+" },
  { icon: Award, label: "Certificates Issued", value: "8,500+" },
  { icon: TrendingUp, label: "Success Rate", value: "94%" },
]

const features = [
  {
    icon: Target,
    title: "Expert-Led Courses",
    description: "Learn from industry professionals with years of real-world experience",
  },
  {
    icon: Zap,
    title: "Hands-On Projects",
    description: "Build real projects and create a portfolio that showcases your skills",
  },
  {
    icon: Globe,
    title: "Global Community",
    description: "Connect with students and professionals from around the world",
  },
  {
    icon: Bot,
    title: "AI-Powered Learning",
    description: "Get personalized assistance and instant answers with our AI tutor",
  },
]

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative py-20 lg:py-32 overflow-hidden">
        <div className="absolute inset-0 gradient-bg opacity-10"></div>
        <div className="container relative">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            <Badge variant="secondary" className="mb-4">
              🚀 New AI-Powered Learning Experience
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
              Master Digital Marketing &<span className="gradient-text"> Web Development</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Join thousands of students learning cutting-edge skills in digital marketing, web development, and
              emerging technologies with expert-led courses.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" className="text-lg px-8">
                <Link href="/courses">
                  Explore Courses
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="text-lg px-8 bg-transparent">
                <Link href="/ai-chat">
                  <Bot className="mr-2 h-5 w-5" />
                  Try AI Assistant
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-muted/50">
        <div className="container">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center space-y-2">
                <stat.icon className="h-8 w-8 text-primary mx-auto" />
                <div className="text-3xl font-bold">{stat.value}</div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Courses */}
      <section className="py-20">
        <div className="container">
          <div className="text-center space-y-4 mb-12">
            <h2 className="text-3xl md:text-4xl font-bold">Featured Courses</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Start your learning journey with our most popular and comprehensive courses
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredCourses.map((course) => (
              <Card key={course.id} className="group hover:shadow-lg transition-all duration-300">
                <div className="aspect-video bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 rounded-t-lg flex items-center justify-center">
                  <Play className="h-12 w-12 text-primary group-hover:scale-110 transition-transform" />
                </div>
                <CardHeader>
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="secondary">{course.level}</Badge>
                    <div className="flex items-center space-x-1">
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      <span className="text-sm font-medium">{course.rating}</span>
                    </div>
                  </div>
                  <CardTitle className="group-hover:text-primary transition-colors">{course.title}</CardTitle>
                  <CardDescription>{course.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <span>{course.duration}</span>
                    <span>{course.students} students</span>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-medium text-sm">What you'll learn:</h4>
                    <div className="flex flex-wrap gap-1">
                      {course.features.slice(0, 3).map((feature, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {feature}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4">
                    <span className="text-2xl font-bold text-primary">{course.price}</span>
                    <Button asChild>
                      <Link href={`/courses/${course.id}`}>
                        Learn More
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="text-center mt-12">
            <Button asChild variant="outline" size="lg">
              <Link href="/courses">
                View All Courses
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-muted/50">
        <div className="container">
          <div className="text-center space-y-4 mb-12">
            <h2 className="text-3xl md:text-4xl font-bold">Why Choose Tobix Tech?</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              We provide the tools, community, and support you need to succeed in your learning journey
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="text-center hover:shadow-lg transition-shadow">
                <CardContent className="pt-6">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="container">
          <Card className="gradient-bg text-white">
            <CardContent className="p-12 text-center">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to Start Your Learning Journey?</h2>
              <p className="text-xl opacity-90 mb-8 max-w-2xl mx-auto">
                Join thousands of students who have transformed their careers with our expert-led courses
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button asChild size="lg" variant="secondary" className="text-lg px-8">
                  <Link href="/courses">
                    Browse Courses
                    <BookOpen className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="text-lg px-8 bg-white/10 border-white/20 text-white hover:bg-white/20"
                >
                  <Link href="/contact">
                    Contact Us
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  )
}
