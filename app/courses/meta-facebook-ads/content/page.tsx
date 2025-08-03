import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckCircle, Play, Download, ExternalLink } from "lucide-react"

export default function MetaFacebookAdsContent() {
  return (
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <Badge className="mb-4 bg-green-500">Access Granted</Badge>
          <h1 className="text-4xl font-bold mb-4">Meta Facebook Ads Mastery</h1>
          <p className="text-xl text-gray-600 dark:text-gray-300">Complete Tutorial & Resources</p>
        </div>

        {/* Tutorial Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Play className="h-5 w-5 mr-2" />
                  Module 1: Facebook Ads Manager Setup
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <h3 className="text-lg font-semibold">Getting Started with Facebook Ads Manager</h3>
                <p className="text-gray-600 dark:text-gray-300">
                  Welcome to the complete Facebook Ads Mastery course! In this first module, we'll set up your Facebook
                  Ads Manager account and understand the interface.
                </p>

                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">What You'll Learn:</h4>
                  <ul className="space-y-1 text-sm">
                    <li className="flex items-center">
                      <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                      Creating your Business Manager account
                    </li>
                    <li className="flex items-center">
                      <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                      Setting up payment methods
                    </li>
                    <li className="flex items-center">
                      <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                      Understanding the Ads Manager interface
                    </li>
                    <li className="flex items-center">
                      <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                      Installing Facebook Pixel
                    </li>
                  </ul>
                </div>

                <div className="space-y-4">
                  <h4 className="font-semibold">Step 1: Create Your Business Manager Account</h4>
                  <p className="text-gray-600 dark:text-gray-300">
                    Go to business.facebook.com and click "Create Account". This is essential for managing your ads
                    professionally and keeping your personal and business accounts separate.
                  </p>

                  <h4 className="font-semibold">Step 2: Add Your Facebook Page</h4>
                  <p className="text-gray-600 dark:text-gray-300">
                    In Business Manager, go to Business Settings → Pages → Add. You can either add an existing page or
                    create a new one for your business.
                  </p>

                  <h4 className="font-semibold">Step 3: Set Up Payment Method</h4>
                  <p className="text-gray-600 dark:text-gray-300">
                    Navigate to Business Settings → Payments → Payment Methods. Add your credit card or PayPal account
                    to fund your advertising campaigns.
                  </p>

                  <h4 className="font-semibold">Step 4: Install Facebook Pixel</h4>
                  <p className="text-gray-600 dark:text-gray-300">
                    The Facebook Pixel is crucial for tracking conversions and optimizing your ads. Go to Events Manager
                    → Connect Data Sources → Web → Facebook Pixel.
                  </p>

                  <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg">
                    <h5 className="font-semibold text-yellow-800 dark:text-yellow-200 mb-2">Pro Tip:</h5>
                    <p className="text-yellow-700 dark:text-yellow-300 text-sm">
                      Always use Business Manager instead of your personal Facebook account for advertising. This
                      provides better organization, security, and professional credibility.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Module 2: Campaign Structure & Objectives</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <h3 className="text-lg font-semibold">Understanding Facebook's Three-Level Structure</h3>
                <p className="text-gray-600 dark:text-gray-300">
                  Facebook ads are organized in a three-level hierarchy: Campaign → Ad Set → Ad. Each level serves a
                  specific purpose.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                    <h4 className="font-semibold text-blue-800 dark:text-blue-200">Campaign Level</h4>
                    <p className="text-sm text-blue-600 dark:text-blue-300">
                      Choose your objective (Traffic, Conversions, etc.)
                    </p>
                  </div>
                  <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                    <h4 className="font-semibold text-green-800 dark:text-green-200">Ad Set Level</h4>
                    <p className="text-sm text-green-600 dark:text-green-300">Define audience, budget, and placement</p>
                  </div>
                  <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg">
                    <h4 className="font-semibold text-purple-800 dark:text-purple-200">Ad Level</h4>
                    <p className="text-sm text-purple-600 dark:text-purple-300">Create your ad creative and copy</p>
                  </div>
                </div>

                <h4 className="font-semibold">Choosing the Right Campaign Objective</h4>
                <ul className="space-y-2 text-sm">
                  <li>
                    <strong>Traffic:</strong> Drive people to your website
                  </li>
                  <li>
                    <strong>Conversions:</strong> Get people to take action on your website
                  </li>
                  <li>
                    <strong>Lead Generation:</strong> Collect leads directly on Facebook
                  </li>
                  <li>
                    <strong>Brand Awareness:</strong> Increase awareness of your brand
                  </li>
                  <li>
                    <strong>Reach:</strong> Show your ad to as many people as possible
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Course Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Module 1</span>
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Module 2</span>
                    <div className="w-4 h-4 border-2 border-gray-300 rounded-full" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Module 3</span>
                    <div className="w-4 h-4 border-2 border-gray-300 rounded-full" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Module 4</span>
                    <div className="w-4 h-4 border-2 border-gray-300 rounded-full" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Module 5</span>
                    <div className="w-4 h-4 border-2 border-gray-300 rounded-full" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Module 6</span>
                    <div className="w-4 h-4 border-2 border-gray-300 rounded-full" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Resources</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button variant="outline" size="sm" className="w-full justify-start bg-transparent">
                  <Download className="h-4 w-4 mr-2" />
                  Course Workbook
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start bg-transparent">
                  <Download className="h-4 w-4 mr-2" />
                  Ad Templates
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start bg-transparent">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Facebook Ads Manager
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start bg-transparent">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Business Manager
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Need Help?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">Have questions about this course?</p>
                <Button size="sm" className="w-full">
                  Contact Support
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
