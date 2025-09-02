import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { ArrowRight, Code, Palette, Zap, Users, Star, Bot, Sparkles } from "lucide-react"

export default function HomePage() {
  return (
    <div className="min-h-screen pt-16">
      {/* Floating AI Button */}
      <Link href="/ai-chat" className="fixed bottom-6 right-6 z-40 group">
        <Button
          size="lg"
          className="rounded-full w-14 h-14 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 shadow-lg hover:shadow-xl transition-all duration-300 group-hover:scale-110"
        >
          <Bot className="h-6 w-6 text-white" />
          <Sparkles className="absolute -top-1 -right-1 h-4 w-4 text-yellow-300 animate-pulse" />
        </Button>
      </Link>

      {/* Hero Section */}
      <section className="py-20 px-4 md:px-12 lg:px-24 bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-slate-900 dark:to-slate-800">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8 fade-in">
              <div className="space-y-4">
                <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                  Welcome to TobixTech
                </Badge>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
                  Hi, I'm{" "}
                  <span className="bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">
                    Ikeh Dominion
                  </span>
                </h1>
                <h2 className="text-2xl md:text-3xl text-muted-foreground">
                  Full-Stack Developer & Digital Marketing Expert
                </h2>
                <p className="text-lg text-muted-foreground max-w-2xl">
                  I create stunning web applications and teach comprehensive digital marketing strategies. From React
                  and Next.js to Google Ads and Facebook marketing - I help businesses grow online.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <Button asChild size="lg" className="btn-hover">
                  <Link href="/projects">
                    View My Work <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="btn-hover bg-transparent">
                  <Link href="/courses">Explore Courses</Link>
                </Button>
              </div>

              <div className="flex items-center space-x-8 pt-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">50+</div>
                  <div className="text-sm text-muted-foreground">Projects</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">100+</div>
                  <div className="text-sm text-muted-foreground">Happy Clients</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">5+</div>
                  <div className="text-sm text-muted-foreground">Years Experience</div>
                </div>
              </div>
            </div>

            <div className="relative slide-up">
              <div className="relative w-full max-w-md mx-auto">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-purple-500 rounded-full blur-3xl opacity-20 animate-pulse" />
                <div className="relative aspect-square rounded-full overflow-hidden border-4 border-primary shadow-2xl">
                  <img src="/placeholder-user.jpg" alt="Ikeh Dominion" className="w-full h-full object-cover" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="py-16 px-4 md:px-12 lg:px-24">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">
              What I <span className="text-primary">Offer</span>
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Comprehensive web development and digital marketing solutions
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Code,
                title: "Web Development",
                description: "Modern, responsive websites built with React, Next.js, and cutting-edge technologies",
                color: "text-blue-500",
                bg: "bg-blue-100 dark:bg-blue-900",
              },
              {
                icon: Palette,
                title: "UI/UX Design",
                description: "Beautiful, user-friendly interfaces that convert visitors to customers",
                color: "text-green-500",
                bg: "bg-green-100 dark:bg-green-900",
              },
              {
                icon: Zap,
                title: "Digital Marketing",
                description: "Google Ads, Facebook Ads, and comprehensive marketing strategies",
                color: "text-purple-500",
                bg: "bg-purple-100 dark:bg-purple-900",
              },
              {
                icon: Users,
                title: "Consulting",
                description: "Strategic guidance and custom solutions for your business needs",
                color: "text-orange-500",
                bg: "bg-orange-100 dark:bg-orange-900",
              },
            ].map((service, index) => (
              <Card key={index} className="card-hover border-0 shadow-lg">
                <CardHeader className="text-center">
                  <div className={`w-12 h-12 ${service.bg} rounded-lg flex items-center justify-center mx-auto mb-4`}>
                    <service.icon className={`h-6 w-6 ${service.color}`} />
                  </div>
                  <CardTitle className="text-lg">{service.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground text-center">{service.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Courses */}
      <section className="py-16 px-4 md:px-12 lg:px-24 bg-muted/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">
              Featured <span className="text-primary">Courses</span>
            </h2>
            <p className="text-muted-foreground">Master in-demand skills with our expert-led courses</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                title: "Google Ads Mastery",
                description: "Master all Google advertising platforms",
                price: "$199",
                students: "2,100+",
                rating: 4.9,
                image: "/placeholder.jpg",
              },
              {
                title: "Facebook Ads Pro",
                description: "Advanced Facebook & Instagram advertising",
                price: "$149",
                students: "1,850+",
                rating: 4.8,
                image: "/placeholder.jpg",
              },
              {
                title: "React & Next.js",
                description: "Build modern web applications",
                price: "$199",
                students: "1,650+",
                rating: 4.9,
                image: "/placeholder.jpg",
              },
            ].map((course, index) => (
              <Card key={index} className="card-hover border-0 shadow-lg overflow-hidden">
                <div className="h-48 overflow-hidden">
                  <img
                    src={course.image || "/placeholder.svg"}
                    alt={course.title}
                    className="w-full h-full object-cover transition-transform hover:scale-105"
                  />
                </div>
                <CardContent className="p-6">
                  <h3 className="text-xl font-bold mb-2">{course.title}</h3>
                  <p className="text-muted-foreground mb-4">{course.description}</p>

                  <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                    <div className="flex items-center">
                      <Users className="h-4 w-4 mr-1" />
                      {course.students}
                    </div>
                    <div className="flex items-center">
                      <Star className="h-4 w-4 mr-1 fill-yellow-400 text-yellow-400" />
                      {course.rating}
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="text-2xl font-bold text-primary">{course.price}</div>
                    <Button asChild>
                      <Link href="/courses">View Course</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="text-center mt-8">
            <Button asChild size="lg" className="btn-hover">
              <Link href="/courses">
                View All Courses <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 px-4 md:px-12 lg:px-24 bg-gradient-to-r from-blue-500 to-purple-600 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to Start Your Journey?</h2>
          <p className="text-xl mb-8 opacity-90">
            Let's work together to bring your ideas to life and grow your business
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" variant="secondary" className="btn-hover">
              <Link href="/contact">
                Get In Touch <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="btn-hover border-white text-white hover:bg-white hover:text-blue-600 bg-transparent"
            >
              <Link href="/courses">View Courses</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
