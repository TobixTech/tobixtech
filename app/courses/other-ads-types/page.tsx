"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Clock, Sparkles, Zap, Rocket, ArrowRight, Bell, Star, TrendingUp } from "lucide-react"

export default function OtherAdsTypesPage() {
  return (
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <Badge className="mb-4 bg-gradient-to-r from-orange-500 to-red-600 text-white animate-pulse">
            <Sparkles className="w-3 h-3 mr-1" />
            Coming Soon
          </Badge>
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
            Other Advertising Platforms
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-6">
            Expand your advertising expertise with courses on emerging and specialized platforms
          </p>
        </div>

        {/* Coming Soon Message */}
        <Card className="max-w-2xl mx-auto mb-12 bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 border-orange-200 dark:border-orange-700">
          <CardHeader className="text-center">
            <div className="w-20 h-20 bg-gradient-to-r from-orange-500 to-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Rocket className="w-10 h-10 text-white" />
            </div>
            <CardTitle className="text-2xl bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
              COMING SOON.......
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-lg text-gray-600 dark:text-gray-300 mb-6">
              We're working hard to bring you comprehensive courses on additional advertising platforms. Stay tuned for
              exciting new content!
            </p>
            <div className="flex items-center justify-center space-x-2 text-orange-600 dark:text-orange-400">
              <Clock className="w-5 h-5" />
              <span className="font-semibold">Expected Launch: Q2 2024</span>
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Platforms Preview */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-center mb-8">Upcoming Platform Courses</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* YouTube Ads */}
            <Card className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 border-red-200 dark:border-red-700 opacity-75">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-gradient-to-r from-red-500 to-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-white font-bold text-lg">YT</span>
                </div>
                <h3 className="font-semibold mb-2 text-red-700 dark:text-red-300">YouTube Ads Mastery</h3>
                <p className="text-sm text-red-600 dark:text-red-400 mb-4">
                  Master video advertising on the world's largest video platform
                </p>
                <Badge variant="outline" className="border-red-300 text-red-600">
                  Coming Soon
                </Badge>
              </CardContent>
            </Card>

            {/* LinkedIn Ads */}
            <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200 dark:border-blue-700 opacity-75">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-white font-bold text-lg">Li</span>
                </div>
                <h3 className="font-semibold mb-2 text-blue-700 dark:text-blue-300">LinkedIn Ads Pro</h3>
                <p className="text-sm text-blue-600 dark:text-blue-400 mb-4">
                  B2B advertising excellence on the professional network
                </p>
                <Badge variant="outline" className="border-blue-300 text-blue-600">
                  Coming Soon
                </Badge>
              </CardContent>
            </Card>

            {/* Twitter/X Ads */}
            <Card className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900/20 dark:to-gray-800/20 border-gray-200 dark:border-gray-700 opacity-75">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-gradient-to-r from-gray-700 to-black rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-white font-bold text-lg">X</span>
                </div>
                <h3 className="font-semibold mb-2 text-gray-700 dark:text-gray-300">X (Twitter) Ads</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  Real-time engagement and conversation-driven advertising
                </p>
                <Badge variant="outline" className="border-gray-300 text-gray-600">
                  Coming Soon
                </Badge>
              </CardContent>
            </Card>

            {/* Amazon Ads */}
            <Card className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 border-orange-200 dark:border-orange-700 opacity-75">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-orange-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-white font-bold text-lg">A</span>
                </div>
                <h3 className="font-semibold mb-2 text-orange-700 dark:text-orange-300">Amazon Advertising</h3>
                <p className="text-sm text-orange-600 dark:text-orange-400 mb-4">
                  E-commerce advertising on the world's largest marketplace
                </p>
                <Badge variant="outline" className="border-orange-300 text-orange-600">
                  Coming Soon
                </Badge>
              </CardContent>
            </Card>

            {/* Microsoft Ads */}
            <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 border-green-200 dark:border-green-700 opacity-75">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-white font-bold text-lg">M</span>
                </div>
                <h3 className="font-semibold mb-2 text-green-700 dark:text-green-300">Microsoft Ads (Bing)</h3>
                <p className="text-sm text-green-600 dark:text-green-400 mb-4">
                  Reach audiences on Bing and Microsoft's network
                </p>
                <Badge variant="outline" className="border-green-300 text-green-600">
                  Coming Soon
                </Badge>
              </CardContent>
            </Card>

            {/* Reddit Ads */}
            <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 border-purple-200 dark:border-purple-700 opacity-75">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-white font-bold text-lg">R</span>
                </div>
                <h3 className="font-semibold mb-2 text-purple-700 dark:text-purple-300">Reddit Advertising</h3>
                <p className="text-sm text-purple-600 dark:text-purple-400 mb-4">
                  Community-based advertising on the front page of the internet
                </p>
                <Badge variant="outline" className="border-purple-300 text-purple-600">
                  Coming Soon
                </Badge>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Features Preview */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-center mb-8">What to Expect</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-6">
              <CardContent className="p-0">
                <div className="flex items-center mb-4">
                  <Zap className="w-8 h-8 text-yellow-500 mr-3" />
                  <h3 className="font-semibold">Comprehensive Training</h3>
                </div>
                <p className="text-gray-600 dark:text-gray-300">
                  In-depth courses covering platform-specific strategies, best practices, and advanced techniques for
                  each advertising platform.
                </p>
              </CardContent>
            </Card>
            <Card className="p-6">
              <CardContent className="p-0">
                <div className="flex items-center mb-4">
                  <TrendingUp className="w-8 h-8 text-green-500 mr-3" />
                  <h3 className="font-semibold">Latest Strategies</h3>
                </div>
                <p className="text-gray-600 dark:text-gray-300">
                  Up-to-date content reflecting the latest platform changes, algorithm updates, and industry best
                  practices.
                </p>
              </CardContent>
            </Card>
            <Card className="p-6">
              <CardContent className="p-0">
                <div className="flex items-center mb-4">
                  <Star className="w-8 h-8 text-blue-500 mr-3" />
                  <h3 className="font-semibold">Expert Instruction</h3>
                </div>
                <p className="text-gray-600 dark:text-gray-300">
                  Learn from industry experts with proven track records of success on each advertising platform.
                </p>
              </CardContent>
            </Card>
            <Card className="p-6">
              <CardContent className="p-0">
                <div className="flex items-center mb-4">
                  <Sparkles className="w-8 h-8 text-purple-500 mr-3" />
                  <h3 className="font-semibold">Practical Application</h3>
                </div>
                <p className="text-gray-600 dark:text-gray-300">
                  Hands-on exercises, real-world case studies, and actionable strategies you can implement immediately.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Notification Signup */}
        <Card className="max-w-2xl mx-auto bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 border-blue-200 dark:border-blue-700">
          <CardHeader className="text-center">
            <Bell className="w-12 h-12 mx-auto mb-4 text-blue-500" />
            <CardTitle className="text-xl">Get Notified When Available</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Be the first to know when these exciting new courses launch. We'll send you an email notification as soon
              as they're available.
            </p>
            <Button className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white">
              <Bell className="w-4 h-4 mr-2" />
              Notify Me When Available
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </CardContent>
        </Card>

        {/* Back to Courses */}
        <div className="text-center mt-12">
          <Button variant="outline" className="bg-transparent">
            <ArrowRight className="w-4 h-4 mr-2 rotate-180" />
            Back to All Courses
          </Button>
        </div>
      </div>
    </div>
  )
}
