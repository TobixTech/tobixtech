import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Code, Award, Users, Target, ArrowRight } from "lucide-react"

export default function AboutPage() {
  return (
    <div className="min-h-screen pt-16 py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-7xl mx-auto">
        {/* Hero Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mb-16">
          <div className="space-y-6">
            <div className="space-y-4">
              <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">About TobixTech</Badge>
              <h1 className="text-4xl md:text-5xl font-bold leading-tight">
                Meet <span className="text-primary">Ikeh Dominion</span>
              </h1>
              <p className="text-xl text-muted-foreground">
                Full-Stack Developer & Digital Marketing Expert with 5+ years of experience helping businesses grow
                online.
              </p>
            </div>

            <div className="space-y-4">
              <p className="text-muted-foreground">
                I'm passionate about creating beautiful, functional web applications and teaching others how to master
                digital marketing across multiple platforms. My expertise spans from modern web development with React
                and Next.js to comprehensive advertising strategies on Google, Facebook, Pinterest, and Snapchat.
              </p>
              <p className="text-muted-foreground">
                Through TobixTech, I've helped over 3,000 students and 100+ businesses achieve their digital goals with
                practical, results-driven training and development services.
              </p>
            </div>

            <Button asChild size="lg" className="btn-hover">
              <Link href="/contact">
                Get In Touch <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="relative">
            <div className="relative w-full max-w-md mx-auto">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-purple-500 rounded-2xl blur-3xl opacity-20 animate-pulse" />
              <div className="relative aspect-square rounded-2xl overflow-hidden border-4 border-primary shadow-2xl">
                <img src="/placeholder-user.jpg" alt="Ikeh Dominion" className="w-full h-full object-cover" />
              </div>
            </div>
          </div>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-16">
          {[
            { number: "50+", label: "Projects Completed" },
            { number: "100+", label: "Happy Clients" },
            { number: "3,000+", label: "Students Taught" },
            { number: "5+", label: "Years Experience" },
          ].map((stat, index) => (
            <Card key={index} className="text-center card-hover">
              <CardContent className="p-6">
                <div className="text-3xl font-bold text-primary mb-2">{stat.number}</div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Skills & Expertise */}
        <div className="mb-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">
              Skills & <span className="text-primary">Expertise</span>
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Comprehensive expertise in modern web development and multi-platform digital marketing
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Code,
                title: "Web Development",
                skills: ["React & Next.js", "TypeScript", "Node.js", "MongoDB", "PostgreSQL"],
                color: "text-blue-500",
                bg: "bg-blue-100 dark:bg-blue-900",
              },
              {
                icon: Target,
                title: "Google Advertising",
                skills: ["Search Ads", "Display Ads", "YouTube Ads", "Shopping Ads", "Analytics"],
                color: "text-green-500",
                bg: "bg-green-100 dark:bg-green-900",
              },
              {
                icon: Users,
                title: "Social Media Ads",
                skills: ["Facebook Ads", "Instagram Ads", "Pinterest Ads", "Snapchat Ads", "TikTok Ads"],
                color: "text-purple-500",
                bg: "bg-purple-100 dark:bg-purple-900",
              },
              {
                icon: Award,
                title: "Strategy & Consulting",
                skills: ["Digital Strategy", "Conversion Optimization", "Analytics", "Training", "Mentoring"],
                color: "text-orange-500",
                bg: "bg-orange-100 dark:bg-orange-900",
              },
            ].map((category, index) => (
              <Card key={index} className="card-hover">
                <CardHeader className="text-center">
                  <div className={`w-12 h-12 ${category.bg} rounded-lg flex items-center justify-center mx-auto mb-4`}>
                    <category.icon className={`h-6 w-6 ${category.color}`} />
                  </div>
                  <CardTitle className="text-lg">{category.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {category.skills.map((skill, skillIndex) => (
                      <div key={skillIndex} className="flex items-center text-sm">
                        <div className="w-2 h-2 bg-primary rounded-full mr-2" />
                        {skill}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Mission & Values */}
        <div className="mb-16">
          <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-700 border-0">
            <CardContent className="p-8">
              <div className="text-center mb-8">
                <h2 className="text-3xl font-bold mb-4">
                  Mission & <span className="text-primary">Values</span>
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="text-center">
                  <h3 className="text-xl font-semibold mb-3">Education First</h3>
                  <p className="text-muted-foreground">
                    Providing high-quality, practical education that empowers students to achieve real results in their
                    careers.
                  </p>
                </div>
                <div className="text-center">
                  <h3 className="text-xl font-semibold mb-3">Innovation</h3>
                  <p className="text-muted-foreground">
                    Staying ahead of industry trends and teaching the latest technologies and marketing strategies.
                  </p>
                </div>
                <div className="text-center">
                  <h3 className="text-xl font-semibold mb-3">Results-Driven</h3>
                  <p className="text-muted-foreground">
                    Focusing on practical skills and strategies that deliver measurable business outcomes.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* CTA Section */}
        <div className="text-center">
          <Card className="bg-gradient-to-r from-blue-500 to-purple-600 text-white border-0">
            <CardContent className="p-8">
              <h2 className="text-3xl font-bold mb-4">Ready to Work Together?</h2>
              <p className="text-xl mb-6 opacity-90">Let's discuss your project or learning goals</p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button asChild size="lg" variant="secondary" className="btn-hover">
                  <Link href="/contact">
                    Start a Project <ArrowRight className="ml-2 h-4 w-4" />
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
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
