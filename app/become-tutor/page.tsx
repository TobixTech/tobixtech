"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import {
  GraduationCap,
  Users,
  Handshake,
  Star,
  DollarSign,
  CheckCircle,
  ArrowRight,
  Mail,
  Phone,
  Globe,
} from "lucide-react"

export default function BecomeTutorPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    website: "",
    opportunityType: "",
    expertise: "",
    experience: "",
    bio: "",
    availability: "",
    expectedRate: "",
    portfolio: "",
    agreeToTerms: false,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.agreeToTerms) {
      toast({
        title: "Terms Required",
        description: "Please agree to the terms and conditions",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch("/api/tutor-application", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        toast({
          title: "Application Submitted!",
          description: "We'll review your application and get back to you within 48 hours.",
        })
        // Reset form
        setFormData({
          name: "",
          email: "",
          phone: "",
          website: "",
          opportunityType: "",
          expertise: "",
          experience: "",
          bio: "",
          availability: "",
          expectedRate: "",
          portfolio: "",
          agreeToTerms: false,
        })
      } else {
        throw new Error("Failed to submit application")
      }
    } catch (error) {
      toast({
        title: "Submission Failed",
        description: "Please try again later or contact us directly.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const opportunities = [
    {
      type: "instructor",
      title: "Course Instructor",
      icon: GraduationCap,
      description: "Create and teach comprehensive courses",
      benefits: ["Revenue sharing", "Marketing support", "Student analytics", "Course creation tools"],
    },
    {
      type: "mentor",
      title: "1-on-1 Mentor",
      icon: Users,
      description: "Provide personalized mentoring sessions",
      benefits: ["Flexible schedule", "Direct student interaction", "Higher hourly rates", "Build relationships"],
    },
    {
      type: "partner",
      title: "Business Partner",
      icon: Handshake,
      description: "Collaborate on platform development",
      benefits: ["Equity opportunities", "Strategic input", "Long-term partnership", "Platform growth"],
    },
  ]

  const expertiseAreas = [
    "Web Development",
    "Mobile Development",
    "Data Science",
    "Machine Learning",
    "Digital Marketing",
    "UI/UX Design",
    "DevOps",
    "Cybersecurity",
    "Blockchain",
    "Cloud Computing",
    "Project Management",
    "Business Strategy",
  ]

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
        <div className="max-w-7xl mx-auto px-4 md:px-12 lg:px-24 py-16">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-6">Join Our Teaching Community</h1>
            <p className="text-xl mb-8 max-w-3xl mx-auto">
              Share your expertise, inspire learners worldwide, and build a rewarding career in education technology
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Badge variant="secondary" className="text-lg px-4 py-2">
                <Star className="h-4 w-4 mr-2" />
                4.9/5 Instructor Rating
              </Badge>
              <Badge variant="secondary" className="text-lg px-4 py-2">
                <Users className="h-4 w-4 mr-2" />
                10,000+ Students Taught
              </Badge>
              <Badge variant="secondary" className="text-lg px-4 py-2">
                <DollarSign className="h-4 w-4 mr-2" />
                Competitive Revenue Share
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-12 lg:px-24 py-12">
        {/* Opportunities */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center mb-12">Choose Your Path</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {opportunities.map((opportunity) => {
              const Icon = opportunity.icon
              return (
                <Card key={opportunity.type} className="hover:shadow-lg transition-shadow">
                  <CardHeader className="text-center">
                    <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Icon className="h-8 w-8 text-blue-500" />
                    </div>
                    <CardTitle className="text-xl">{opportunity.title}</CardTitle>
                    <p className="text-gray-600 dark:text-gray-300">{opportunity.description}</p>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {opportunity.benefits.map((benefit, index) => (
                        <li key={index} className="flex items-center space-x-2">
                          <CheckCircle className="h-4 w-4 text-green-500" />
                          <span className="text-sm">{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>

        {/* Application Form */}
        <div className="max-w-4xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl text-center">Application Form</CardTitle>
              <p className="text-center text-gray-600 dark:text-gray-300">
                Tell us about yourself and how you'd like to contribute to our community
              </p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Personal Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <Label htmlFor="name">Full Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => handleInputChange("name", e.target.value)}
                      required
                      placeholder="Your full name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email Address *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange("email", e.target.value)}
                      required
                      placeholder="your.email@example.com"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => handleInputChange("phone", e.target.value)}
                      placeholder="+1 (555) 123-4567"
                    />
                  </div>
                  <div>
                    <Label htmlFor="website">Website/Portfolio</Label>
                    <Input
                      id="website"
                      value={formData.website}
                      onChange={(e) => handleInputChange("website", e.target.value)}
                      placeholder="https://yourwebsite.com"
                    />
                  </div>
                </div>

                {/* Opportunity Type */}
                <div>
                  <Label htmlFor="opportunityType">Opportunity Type *</Label>
                  <Select
                    value={formData.opportunityType}
                    onValueChange={(value) => handleInputChange("opportunityType", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select your preferred opportunity" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="instructor">Course Instructor</SelectItem>
                      <SelectItem value="mentor">1-on-1 Mentor</SelectItem>
                      <SelectItem value="partner">Business Partner</SelectItem>
                      <SelectItem value="multiple">Multiple Opportunities</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Expertise */}
                <div>
                  <Label htmlFor="expertise">Area of Expertise *</Label>
                  <Select value={formData.expertise} onValueChange={(value) => handleInputChange("expertise", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select your primary expertise" />
                    </SelectTrigger>
                    <SelectContent>
                      {expertiseAreas.map((area) => (
                        <SelectItem key={area} value={area.toLowerCase().replace(/\s+/g, "-")}>
                          {area}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Experience */}
                <div>
                  <Label htmlFor="experience">Years of Experience *</Label>
                  <Select value={formData.experience} onValueChange={(value) => handleInputChange("experience", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select your experience level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1-2">1-2 years</SelectItem>
                      <SelectItem value="3-5">3-5 years</SelectItem>
                      <SelectItem value="6-10">6-10 years</SelectItem>
                      <SelectItem value="10+">10+ years</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Bio */}
                <div>
                  <Label htmlFor="bio">Professional Bio *</Label>
                  <Textarea
                    id="bio"
                    value={formData.bio}
                    onChange={(e) => handleInputChange("bio", e.target.value)}
                    required
                    placeholder="Tell us about your background, experience, and what you're passionate about teaching..."
                    rows={4}
                  />
                </div>

                {/* Availability and Rate */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <Label htmlFor="availability">Availability</Label>
                    <Select
                      value={formData.availability}
                      onValueChange={(value) => handleInputChange("availability", value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select your availability" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="part-time">Part-time (10-20 hrs/week)</SelectItem>
                        <SelectItem value="full-time">Full-time (40+ hrs/week)</SelectItem>
                        <SelectItem value="flexible">Flexible schedule</SelectItem>
                        <SelectItem value="weekends">Weekends only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="expectedRate">Expected Rate (USD/hour)</Label>
                    <Input
                      id="expectedRate"
                      value={formData.expectedRate}
                      onChange={(e) => handleInputChange("expectedRate", e.target.value)}
                      placeholder="e.g., $50-100"
                    />
                  </div>
                </div>

                {/* Terms */}
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="terms"
                    checked={formData.agreeToTerms}
                    onCheckedChange={(checked) => handleInputChange("agreeToTerms", checked as boolean)}
                  />
                  <Label htmlFor="terms" className="text-sm">
                    I agree to the terms and conditions and privacy policy *
                  </Label>
                </div>

                {/* Submit */}
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center space-x-2"
                  size="lg"
                >
                  {isSubmitting ? (
                    <span>Submitting Application...</span>
                  ) : (
                    <>
                      <span>Submit Application</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Contact Info */}
        <div className="mt-16 text-center">
          <h3 className="text-2xl font-bold mb-6">Questions? Get in Touch</h3>
          <div className="flex flex-wrap justify-center gap-8">
            <div className="flex items-center space-x-2">
              <Mail className="h-5 w-5 text-blue-500" />
              <span>careers@tobixtechnology.com</span>
            </div>
            <div className="flex items-center space-x-2">
              <Phone className="h-5 w-5 text-blue-500" />
              <span>+1 (555) 123-4567</span>
            </div>
            <div className="flex items-center space-x-2">
              <Globe className="h-5 w-5 text-blue-500" />
              <span>tobixtechnology.com</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
