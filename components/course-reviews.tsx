"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { useToast } from "@/hooks/use-toast"
import { Star, ThumbsUp, ThumbsDown, MessageSquare, User } from "lucide-react"

interface Review {
  id: number
  studentName: string
  studentAvatar?: string
  rating: number
  comment: string
  date: string
  helpful: number
  notHelpful: number
  verified: boolean
}

interface CourseReviewsProps {
  courseId: string
  courseName: string
  reviews?: Review[]
  averageRating?: number
  totalReviews?: number
}

export default function CourseReviews({
  courseId,
  courseName,
  reviews = [],
  averageRating = 4.5,
  totalReviews = 23,
}: CourseReviewsProps) {
  const [newReview, setNewReview] = useState({ rating: 0, comment: "" })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showReviewForm, setShowReviewForm] = useState(false)
  const { toast } = useToast()

  // Mock reviews data
  const mockReviews: Review[] = [
    {
      id: 1,
      studentName: "John Doe",
      studentAvatar: "/placeholder-user.jpg",
      rating: 5,
      comment:
        "Excellent course! The instructor explains complex concepts in a very clear and understandable way. The hands-on projects really helped me apply what I learned.",
      date: "2024-01-15",
      helpful: 12,
      notHelpful: 1,
      verified: true,
    },
    {
      id: 2,
      studentName: "Jane Smith",
      studentAvatar: "/placeholder-user.jpg",
      rating: 4,
      comment:
        "Great content overall. The course covers all the essential topics, though I wish there were more advanced examples. Still highly recommend it!",
      date: "2024-01-12",
      helpful: 8,
      notHelpful: 0,
      verified: true,
    },
    {
      id: 3,
      studentName: "Mike Johnson",
      studentAvatar: "/placeholder-user.jpg",
      rating: 5,
      comment:
        "This course exceeded my expectations. The practical approach and real-world examples made learning enjoyable and effective.",
      date: "2024-01-10",
      helpful: 15,
      notHelpful: 2,
      verified: true,
    },
  ]

  const displayReviews = reviews.length > 0 ? reviews : mockReviews

  // Calculate rating distribution
  const ratingDistribution = [5, 4, 3, 2, 1].map((rating) => {
    const count = displayReviews.filter((review) => review.rating === rating).length
    const percentage = totalReviews > 0 ? (count / totalReviews) * 100 : 0
    return { rating, count, percentage }
  })

  const handleSubmitReview = async () => {
    if (newReview.rating === 0) {
      toast({
        title: "Rating Required",
        description: "Please select a star rating",
        variant: "destructive",
      })
      return
    }

    if (newReview.comment.trim().length < 10) {
      toast({
        title: "Comment Too Short",
        description: "Please write at least 10 characters",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch("/api/course-reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          rating: newReview.rating,
          comment: newReview.comment,
        }),
      })

      if (response.ok) {
        toast({
          title: "Review Submitted!",
          description: "Thank you for your feedback. Your review will be published after moderation.",
        })
        setNewReview({ rating: 0, comment: "" })
        setShowReviewForm(false)
      } else {
        throw new Error("Failed to submit review")
      }
    } catch (error) {
      toast({
        title: "Submission Failed",
        description: "Please try again later",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const renderStars = (rating: number, interactive = false, onRate?: (rating: number) => void) => {
    return (
      <div className="flex space-x-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-5 w-5 ${
              star <= rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"
            } ${interactive ? "cursor-pointer hover:text-yellow-400" : ""}`}
            onClick={() => interactive && onRate?.(star)}
          />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Reviews Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <MessageSquare className="h-5 w-5" />
            <span>Student Reviews</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Rating Summary */}
            <div className="text-center">
              <div className="text-4xl font-bold mb-2">{averageRating}</div>
              <div className="flex justify-center mb-2">{renderStars(Math.round(averageRating))}</div>
              <p className="text-gray-600 dark:text-gray-400">Based on {totalReviews} reviews</p>
            </div>

            {/* Rating Distribution */}
            <div className="space-y-2">
              {ratingDistribution.map(({ rating, count, percentage }) => (
                <div key={rating} className="flex items-center space-x-3">
                  <span className="text-sm w-8">{rating} ★</span>
                  <Progress value={percentage} className="flex-1" />
                  <span className="text-sm text-gray-600 dark:text-gray-400 w-8">{count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Write Review Button */}
          <div className="mt-6 text-center">
            <Button
              onClick={() => setShowReviewForm(!showReviewForm)}
              variant="outline"
              className="flex items-center space-x-2"
            >
              <MessageSquare className="h-4 w-4" />
              <span>Write a Review</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Review Form */}
      {showReviewForm && (
        <Card>
          <CardHeader>
            <CardTitle>Write Your Review</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Your Rating</label>
              {renderStars(newReview.rating, true, (rating) => setNewReview((prev) => ({ ...prev, rating })))}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Your Review</label>
              <Textarea
                value={newReview.comment}
                onChange={(e) => setNewReview((prev) => ({ ...prev, comment: e.target.value }))}
                placeholder="Share your experience with this course..."
                rows={4}
              />
            </div>

            <div className="flex space-x-4">
              <Button onClick={handleSubmitReview} disabled={isSubmitting} className="flex-1">
                {isSubmitting ? "Submitting..." : "Submit Review"}
              </Button>
              <Button variant="outline" onClick={() => setShowReviewForm(false)} className="flex-1">
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Reviews List */}
      <div className="space-y-6">
        <h3 className="text-xl font-semibold">All Reviews</h3>
        {displayReviews.map((review) => (
          <Card key={review.id}>
            <CardContent className="p-6">
              <div className="flex items-start space-x-4">
                <Avatar>
                  <AvatarImage src={review.studentAvatar || "/placeholder.svg"} />
                  <AvatarFallback>
                    <User className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-3">
                      <h4 className="font-semibold">{review.studentName}</h4>
                      {review.verified && (
                        <Badge variant="secondary" className="text-xs">
                          Verified Student
                        </Badge>
                      )}
                    </div>
                    <span className="text-sm text-gray-500">{review.date}</span>
                  </div>

                  <div className="flex items-center space-x-2 mb-3">{renderStars(review.rating)}</div>

                  <p className="text-gray-700 dark:text-gray-300 mb-4">{review.comment}</p>

                  <div className="flex items-center space-x-4">
                    <Button variant="ghost" size="sm" className="flex items-center space-x-1">
                      <ThumbsUp className="h-4 w-4" />
                      <span>{review.helpful}</span>
                    </Button>
                    <Button variant="ghost" size="sm" className="flex items-center space-x-1">
                      <ThumbsDown className="h-4 w-4" />
                      <span>{review.notHelpful}</span>
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
