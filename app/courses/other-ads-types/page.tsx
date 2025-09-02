"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Clock, BookOpen, Sparkles, ArrowRight, Star } from "lucide-react"

const upcomingAdTypes = [
  {
    title: "YouTube Ads Mastery",
    description: "Master video advertising on the world's second largest search engine",
    estimatedLaunch: "Q2 2024",
    features: ["Video ad creation", "YouTube SEO", "Audience targeting", "Analytics mastery"],
  },
  {
    title: "LinkedIn Ads Professional",
    description: "B2B advertising strategies for professional networking",
    estimatedLaunch: "Q2 2024",
    features: ["Lead generation", "Professional targeting", "Sponsored content", "InMail campaigns"],
  },
  {
    title: "Twitter/X Ads Strategy",
    description: "Real-time advertising on the conversation platform",
    estimatedLaunch: "Q3 2024",
    features: ["Promoted tweets", "Trend advertising", "Event targeting", "Conversation ads"],
  },
  {
    title: "Amazon Advertising",
    description: "E-commerce advertising within the Amazon ecosystem",
    estimatedLaunch: "Q3 2024",
    features: ["Sponsored products", "Brand advertising", "DSP campaigns", "Amazon SEO"],
  },
  {
    title: "Microsoft Ads (Bing)",
    description: "Reach audiences on Microsoft's search network",
    estimatedLaunch: "Q4 2024",
    features: ["Search campaigns", "Shopping ads", "Audience targeting", "Import from Google"],
  },
  {
    title: "Reddit Advertising",
    description: "Community-based advertising strategies",
    estimatedLaunch: "Q4 2024",
    features: ["Community targeting", "Native advertising", "AMA promotions", "Subreddit marketing"],
  },
]

export default function OtherAdsTypesPage() {
  return (
    <div className="min-h-screen pt-16 bg-gradient-to-br from-indigo-50 to-purple-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="w-20 h-20 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <Sparkles className="h-10 w-10 text-white animate-pulse" />
          </div>
          <h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-4">More Ad Platforms</h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-6 max-w-3xl mx-auto">
            We're expanding our course library to cover every major advertising platform. Stay tuned for comprehensive
            training on these additional platforms.
          </p>

          <div className="flex flex-wrap justify-center gap-4 mb-8">
            <Badge variant="secondary" className="flex items-center gap-2 px-4 py-2">
              <Clock className="h-4 w-4" />
              Coming Soon
            </Badge>
            <Badge variant="secondary" className="flex items-center gap-2 px-4 py-2">
              <BookOpen className="h-4 w-4" />6 New Platforms
            </Badge>
            <Badge variant="secondary" className="flex items-center gap-2 px-4 py-2">
              <Star className="h-4 w-4" />
              Expert-Led Training
            </Badge>
          </div>
        </div>

        {/* Coming Soon Banner */}
        <Card className="mb-12 bg-gradient-to-r from-indigo-500 to-purple-500 text-white border-0">
          <CardContent className="text-center py-12">
            <Sparkles className="h-16 w-16 mx-auto mb-6 animate-bounce" />
            <h2 className="text-4xl font-bold mb-4">COMING SOON...</h2>
            <p className="text-xl mb-6 opacity-90">
              We're working hard to bring you the most comprehensive advertising education platform
            </p>
            <Button
              variant="secondary"
              size="lg"
              onClick={() =>
                window.open("mailto:tobixtechcourses@gmail.com?subject=Notify Me - New Course Launch", "_blank")
              }
              className="bg-white text-indigo-600 hover:bg-gray-100"
            >
              Notify Me When Available
            </Button>
          </CardContent>
        </Card>

        {/* Upcoming Courses Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {upcomingAdTypes.map((course, index) => (
            <Card key={index} className="relative overflow-hidden group hover:shadow-xl transition-all duration-300">
              <div className="absolute top-4 right-4">
                <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-300">
                  {course.estimatedLaunch}
                </Badge>
              </div>

              <CardHeader className="pb-4">
                <CardTitle className="text-xl mb-2 group-hover:text-indigo-600 transition-colors">
                  {course.title}
                </CardTitle>
                <p className="text-gray-600 dark:text-gray-400 text-sm">{course.description}</p>
              </CardHeader>

              <CardContent>
                <div className="space-y-2 mb-4">
                  <h4 className="font-semibold text-sm text-gray-700 dark:text-gray-300">What You'll Learn:</h4>
                  <ul className="space-y-1">
                    {course.features.map((feature, featureIndex) => (
                      <li
                        key={featureIndex}
                        className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2"
                      >
                        <ArrowRight className="h-3 w-3 text-indigo-500" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>

                <Button
                  variant="outline"
                  className="w-full group-hover:bg-indigo-50 group-hover:border-indigo-300 transition-colors bg-transparent"
                  disabled
                >
                  Coming Soon
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Newsletter Signup */}
        <Card className="max-w-2xl mx-auto">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl mb-2">Stay Updated</CardTitle>
            <p className="text-gray-600 dark:text-gray-400">
              Be the first to know when new courses launch and get early access discounts
            </p>
          </CardHeader>
          <CardContent className="text-center">
            <div className="space-y-4">
              <Button
                size="lg"
                className="bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600"
                onClick={() =>
                  window.open("mailto:tobixtechcourses@gmail.com?subject=Course Updates Subscription", "_blank")
                }
              >
                Subscribe for Updates
              </Button>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Join 1000+ marketers already subscribed to our course updates
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Current Available Courses CTA */}
        <div className="text-center mt-12">
          <h3 className="text-2xl font-bold mb-4">Ready to Start Learning?</h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Check out our currently available courses while you wait for these new additions
          </p>
          <Button size="lg" variant="outline" onClick={() => (window.location.href = "/courses")}>
            View Available Courses
          </Button>
        </div>
      </div>
    </div>
  )
}
