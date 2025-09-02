import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Clock, Users, Star, ArrowRight, BookOpen, Target, Code, Smartphone, Globe, TrendingUp } from "lucide-react"

const courses = [
  {
    id: "google-ads-mastery",
    title: "Google Ads Mastery",
    description:
      "Master Google Ads with advanced strategies, campaign optimization, and ROI maximization techniques. Learn Search, Display, Shopping, YouTube, and Performance Max campaigns.",
    image: "/placeholder.svg?height=200&width=300&text=Google+Ads",
    duration: "8 weeks",
    level: "Intermediate",
    students: "2,847",
    rating: 4.9,
    price: "$199",
    category: "Digital Marketing",
    icon: Target,
    features: [
      "Search Campaigns",
      "Display Ads",
      "Shopping Ads",
      "YouTube Ads",
      "Performance Max",
      "Analytics & Optimization",
    ],
  },
  {
    id: "meta-facebook-ads",
    title: "Facebook Ads Pro",
    description:
      "Professional Facebook and Instagram advertising with advanced targeting, creative strategies, and conversion optimization for maximum ROI.",
    image: "/placeholder.svg?height=200&width=300&text=Facebook+Ads",
    duration: "6 weeks",
    level: "Intermediate",
    students: "1,923",
    rating: 4.8,
    price: "$149",
    category: "Digital Marketing",
    icon: Users,
    features: [
      "Campaign Setup",
      "Audience Targeting",
      "Creative Testing",
      "Pixel Implementation",
      "Analytics",
      "Scaling Strategies",
    ],
  },
  {
    id: "pinterest-ads-pro",
    title: "Pinterest Ads Pro",
    description:
      "Master Pinterest advertising with visual marketing strategies, audience targeting, and campaign optimization for e-commerce and brand awareness.",
    image: "/placeholder.svg?height=200&width=300&text=Pinterest+Ads",
    duration: "4 weeks",
    level: "Beginner",
    students: "856",
    rating: 4.7,
    price: "$99",
    category: "Digital Marketing",
    icon: TrendingUp,
    features: [
      "Visual Marketing",
      "Pin Creation",
      "Audience Research",
      "Shopping Ads",
      "Analytics",
      "Seasonal Campaigns",
    ],
  },
  {
    id: "snapchat-ads-advanced",
    title: "Snapchat Ads Advanced",
    description:
      "Advanced Snapchat advertising strategies for Gen Z marketing, AR lenses, story ads, and mobile-first campaign optimization.",
    image: "/placeholder.svg?height=200&width=300&text=Snapchat+Ads",
    duration: "5 weeks",
    level: "Advanced",
    students: "634",
    rating: 4.6,
    price: "$129",
    category: "Digital Marketing",
    icon: Smartphone,
    features: [
      "AR Lens Creation",
      "Story Ads",
      "Snap Pixel",
      "Gen Z Marketing",
      "Mobile Optimization",
      "Creative Best Practices",
    ],
  },
  {
    id: "web-development-fundamentals",
    title: "Web Development Fundamentals",
    description:
      "Learn HTML, CSS, JavaScript and modern web development practices from scratch. Build responsive websites and understand web technologies.",
    image: "/placeholder.svg?height=200&width=300&text=Web+Development",
    duration: "12 weeks",
    level: "Beginner",
    students: "3,456",
    rating: 4.9,
    price: "$299",
    category: "Web Development",
    icon: Globe,
    features: [
      "HTML5 & CSS3",
      "JavaScript ES6+",
      "Responsive Design",
      "Git & GitHub",
      "Deployment",
      "Portfolio Projects",
    ],
  },
  {
    id: "react-nextjs-bootcamp",
    title: "React & Next.js Bootcamp",
    description:
      "Build modern web applications with React and Next.js. Learn hooks, state management, server-side rendering, and full-stack development.",
    image: "/placeholder.svg?height=200&width=300&text=React+Next.js",
    duration: "10 weeks",
    level: "Intermediate",
    students: "2,134",
    rating: 4.8,
    price: "$399",
    category: "Web Development",
    icon: Code,
    features: ["React Hooks", "Next.js 14", "TypeScript", "API Routes", "Database Integration", "Deployment"],
  },
]

const categories = ["All", "Digital Marketing", "Web Development"]

export default function CoursesPage() {
  return (
    <div className="container py-12">
      <div className="space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold">Our Courses</h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Master in-demand skills with our comprehensive courses designed by industry experts
          </p>
        </div>

        {/* Category Filter */}
        <div className="flex justify-center space-x-2">
          {categories.map((category) => (
            <Badge
              key={category}
              variant="secondary"
              className="cursor-pointer hover:bg-primary hover:text-primary-foreground"
            >
              {category}
            </Badge>
          ))}
        </div>

        {/* Courses Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {courses.map((course) => (
            <Card key={course.id} className="group hover:shadow-lg transition-all duration-300">
              <div className="aspect-video bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 rounded-t-lg flex items-center justify-center relative overflow-hidden">
                <course.icon className="h-16 w-16 text-primary group-hover:scale-110 transition-transform" />
                <Badge className="absolute top-4 right-4" variant="secondary">
                  {course.category}
                </Badge>
              </div>

              <CardHeader>
                <div className="flex items-center justify-between mb-2">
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
                  <div className="flex items-center space-x-1">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    <span className="text-sm font-medium">{course.rating}</span>
                  </div>
                </div>
                <CardTitle className="group-hover:text-primary transition-colors">{course.title}</CardTitle>
                <CardDescription className="line-clamp-3">{course.description}</CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <div className="flex items-center space-x-1">
                    <Clock className="h-4 w-4" />
                    <span>{course.duration}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Users className="h-4 w-4" />
                    <span>{course.students} students</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-medium text-sm">What you'll learn:</h4>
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

                <div className="flex items-center justify-between pt-4 border-t">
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

        {/* CTA Section */}
        <div className="text-center space-y-4 pt-12">
          <h2 className="text-2xl font-bold">Can't find what you're looking for?</h2>
          <p className="text-muted-foreground">
            We're constantly adding new courses. Contact us to suggest a topic or get notified about upcoming courses.
          </p>
          <Button asChild variant="outline">
            <Link href="/contact">
              <BookOpen className="mr-2 h-4 w-4" />
              Request a Course
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
