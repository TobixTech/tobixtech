"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import {
  Shield,
  Users,
  BookOpen,
  MessageSquare,
  FileText,
  Award,
  LogOut,
  Star,
  Trash2,
  Edit,
  Plus,
  Check,
  X,
  Eye,
} from "lucide-react"
import { useRouter } from "next/navigation"

export default function AdminDashboard() {
  const router = useRouter()
  const { toast } = useToast()
  const [isNewPostDialogOpen, setIsNewPostDialogOpen] = useState(false)
  const [newPost, setNewPost] = useState({ title: "", content: "", category: "" })

  const handleLogout = () => {
    document.cookie = "admin-access=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT"
    toast({
      title: "Logged Out",
      description: "You have been logged out successfully",
    })
    router.push("/")
  }

  const handleDeleteReview = (reviewId: number) => {
    toast({
      title: "Review Deleted",
      description: "The review has been removed successfully",
    })
    // In a real app, you would make an API call to delete the review
  }

  const handleApproveApplication = (applicationId: number) => {
    toast({
      title: "Application Approved",
      description: "The tutor application has been approved",
    })
    // In a real app, you would make an API call to approve the application
  }

  const handleRejectApplication = (applicationId: number) => {
    toast({
      title: "Application Rejected",
      description: "The tutor application has been rejected",
    })
    // In a real app, you would make an API call to reject the application
  }

  const handleCreatePost = () => {
    if (!newPost.title || !newPost.content) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    toast({
      title: "Post Created",
      description: "New blog post has been created successfully",
    })
    setNewPost({ title: "", content: "", category: "" })
    setIsNewPostDialogOpen(false)
    // In a real app, you would make an API call to create the post
  }

  const handleDeletePost = (postId: number) => {
    toast({
      title: "Post Deleted",
      description: "The blog post has been deleted successfully",
    })
    // In a real app, you would make an API call to delete the post
  }

  // Mock data - in a real app, this would come from your backend
  const stats = {
    totalUsers: 156,
    totalCourses: 3,
    totalReviews: 23,
    totalBlogPosts: 8,
    tutorApplications: 5,
    certificatesIssued: 89,
  }

  const recentReviews = [
    {
      id: 1,
      course: "Meta Facebook Ads",
      student: "John Doe",
      rating: 5,
      comment: "Excellent course! Learned so much about Facebook advertising.",
      date: "2024-01-15",
    },
    {
      id: 2,
      course: "Web Development",
      student: "Jane Smith",
      rating: 4,
      comment: "Great content, but could use more practical examples.",
      date: "2024-01-14",
    },
  ]

  const tutorApplications = [
    {
      id: 1,
      name: "Michael Johnson",
      email: "michael@example.com",
      interest: "React Development",
      message: "I have 5 years of experience in React and would love to teach...",
      date: "2024-01-15",
    },
    {
      id: 2,
      name: "Sarah Wilson",
      email: "sarah@example.com",
      interest: "Digital Marketing",
      message: "I'm a certified digital marketing expert with...",
      date: "2024-01-14",
    },
  ]

  const blogPosts = [
    {
      id: 1,
      title: "Getting Started with React Hooks",
      category: "Web Development",
      date: "2024-01-15",
      status: "Published",
    },
    {
      id: 2,
      title: "Advanced JavaScript Patterns",
      category: "Programming",
      date: "2024-01-12",
      status: "Draft",
    },
  ]

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 md:px-12 lg:px-24 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <Shield className="h-8 w-8 text-blue-500" />
              <div>
                <h1 className="text-2xl font-bold">Admin Dashboard</h1>
                <p className="text-sm text-gray-600 dark:text-gray-300">Tobix Technology Management</p>
              </div>
            </div>
            <Button onClick={handleLogout} variant="outline" className="flex items-center space-x-2 bg-transparent">
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-12 lg:px-24 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Total Users</p>
                  <p className="text-2xl font-bold">{stats.totalUsers}</p>
                </div>
                <Users className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Courses</p>
                  <p className="text-2xl font-bold">{stats.totalCourses}</p>
                </div>
                <BookOpen className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Reviews</p>
                  <p className="text-2xl font-bold">{stats.totalReviews}</p>
                </div>
                <MessageSquare className="h-8 w-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Blog Posts</p>
                  <p className="text-2xl font-bold">{stats.totalBlogPosts}</p>
                </div>
                <FileText className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Applications</p>
                  <p className="text-2xl font-bold">{stats.tutorApplications}</p>
                </div>
                <Users className="h-8 w-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Certificates</p>
                  <p className="text-2xl font-bold">{stats.certificatesIssued}</p>
                </div>
                <Award className="h-8 w-8 text-red-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="reviews" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="reviews">Reviews</TabsTrigger>
            <TabsTrigger value="blog">Blog Posts</TabsTrigger>
            <TabsTrigger value="applications">Applications</TabsTrigger>
            <TabsTrigger value="certificates">Certificates</TabsTrigger>
          </TabsList>

          {/* Reviews Management */}
          <TabsContent value="reviews">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <MessageSquare className="h-5 w-5" />
                  <span>Student Reviews</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentReviews.map((review) => (
                    <div key={review.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h4 className="font-semibold">{review.student}</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-300">{review.course}</p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="flex">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`h-4 w-4 ${
                                  i < review.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"
                                }`}
                              />
                            ))}
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteReview(review.id)}
                            className="hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <p className="text-sm mb-2">{review.comment}</p>
                      <p className="text-xs text-gray-500">{review.date}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Blog Management */}
          <TabsContent value="blog">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="flex items-center space-x-2">
                    <FileText className="h-5 w-5" />
                    <span>Blog Posts</span>
                  </CardTitle>
                  <Dialog open={isNewPostDialogOpen} onOpenChange={setIsNewPostDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="flex items-center space-x-2">
                        <Plus className="h-4 w-4" />
                        <span>New Post</span>
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>Create New Blog Post</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium mb-2">Title</label>
                          <Input
                            value={newPost.title}
                            onChange={(e) => setNewPost((prev) => ({ ...prev, title: e.target.value }))}
                            placeholder="Enter post title"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Category</label>
                          <Input
                            value={newPost.category}
                            onChange={(e) => setNewPost((prev) => ({ ...prev, category: e.target.value }))}
                            placeholder="e.g., Web Development, Programming"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-2">Content</label>
                          <Textarea
                            value={newPost.content}
                            onChange={(e) => setNewPost((prev) => ({ ...prev, content: e.target.value }))}
                            placeholder="Write your blog post content..."
                            rows={6}
                          />
                        </div>
                        <div className="flex space-x-2">
                          <Button onClick={handleCreatePost} className="flex-1">
                            Create Post
                          </Button>
                          <Button variant="outline" onClick={() => setIsNewPostDialogOpen(false)} className="flex-1">
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {blogPosts.map((post) => (
                    <div key={post.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-semibold">{post.title}</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-300">Published on {post.date}</p>
                          <Badge variant="secondary" className="mt-2">
                            {post.category}
                          </Badge>
                        </div>
                        <div className="flex space-x-2">
                          <Button size="sm" variant="outline">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="outline">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeletePost(post.id)}
                            className="hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tutor Applications */}
          <TabsContent value="applications">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Users className="h-5 w-5" />
                  <span>Tutor Applications</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {tutorApplications.map((application) => (
                    <div key={application.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h4 className="font-semibold">{application.name}</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-300">{application.email}</p>
                          <Badge variant="outline" className="mt-1">
                            {application.interest}
                          </Badge>
                        </div>
                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleApproveApplication(application.id)}
                            className="hover:bg-green-50 hover:text-green-600"
                          >
                            <Check className="h-4 w-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRejectApplication(application.id)}
                            className="hover:bg-red-50 hover:text-red-600"
                          >
                            <X className="h-4 w-4 mr-1" />
                            Reject
                          </Button>
                        </div>
                      </div>
                      <p className="text-sm mb-2">{application.message}</p>
                      <p className="text-xs text-gray-500">{application.date}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Certificates */}
          <TabsContent value="certificates">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Award className="h-5 w-5" />
                  <span>Certificate Management</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <Award className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Certificate System</h3>
                  <p className="text-gray-600 dark:text-gray-300 mb-4">
                    Manage and re-issue certificates for completed courses
                  </p>
                  <Button
                    onClick={() =>
                      toast({
                        title: "Feature Coming Soon",
                        description: "Certificate management will be available in the next update",
                      })
                    }
                  >
                    View All Certificates
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
