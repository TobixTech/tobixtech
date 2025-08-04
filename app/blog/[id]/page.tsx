"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { ArrowLeft, Calendar, Clock, User, Share2, BookOpen, ThumbsUp, MessageSquare } from "lucide-react"
import { useParams } from "next/navigation"

interface BlogPost {
  id: string
  title: string
  content: string
  author: string
  authorAvatar?: string
  authorBio: string
  date: string
  category: string
  readTime: string
  tags: string[]
  likes: number
  comments: number
}

export default function BlogPostPage() {
  const params = useParams()
  const [post, setPost] = useState<BlogPost | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Mock blog post data - in a real app, you'd fetch this from an API
    const mockPost: BlogPost = {
      id: params.id as string,
      title: "The Future of Web Development: Trends to Watch in 2024",
      content: `
        <h2>Introduction</h2>
        <p>The web development landscape is constantly evolving, and 2024 promises to bring exciting new trends and technologies that will shape how we build and interact with web applications.</p>
        
        <h2>1. AI-Powered Development Tools</h2>
        <p>Artificial Intelligence is revolutionizing how developers write code. From GitHub Copilot to ChatGPT, AI assistants are becoming indispensable tools for modern developers. These tools can:</p>
        <ul>
          <li>Generate code snippets and complete functions</li>
          <li>Debug and optimize existing code</li>
          <li>Provide documentation and explanations</li>
          <li>Suggest best practices and improvements</li>
        </ul>
        
        <h2>2. Server-Side Rendering Renaissance</h2>
        <p>With frameworks like Next.js, Nuxt.js, and SvelteKit leading the charge, server-side rendering is making a strong comeback. The benefits include:</p>
        <ul>
          <li>Improved SEO performance</li>
          <li>Faster initial page loads</li>
          <li>Better user experience</li>
          <li>Enhanced accessibility</li>
        </ul>
        
        <h2>3. WebAssembly (WASM) Adoption</h2>
        <p>WebAssembly is enabling high-performance applications in the browser, opening up new possibilities for web development. We're seeing increased adoption in areas like:</p>
        <ul>
          <li>Gaming and multimedia applications</li>
          <li>Scientific computing</li>
          <li>Image and video processing</li>
          <li>Cryptocurrency and blockchain applications</li>
        </ul>
        
        <h2>4. Progressive Web Apps (PWAs) Evolution</h2>
        <p>PWAs continue to bridge the gap between web and native applications. New capabilities being added include:</p>
        <ul>
          <li>Better offline functionality</li>
          <li>Enhanced push notifications</li>
          <li>Improved device integration</li>
          <li>App store distribution</li>
        </ul>
        
        <h2>Conclusion</h2>
        <p>The future of web development is bright, with new technologies and methodologies emerging to solve complex problems and improve user experiences. Staying updated with these trends will be crucial for developers looking to remain competitive in the evolving landscape.</p>
      `,
      author: "Tobix Technology",
      authorAvatar: "/placeholder-user.jpg",
      authorBio:
        "Expert in web development and digital marketing with over 10 years of experience helping businesses grow online.",
      date: "2024-01-15",
      category: "Web Development",
      readTime: "5 min read",
      tags: ["React", "AI", "Trends", "2024", "WebAssembly", "PWA"],
      likes: 42,
      comments: 8,
    }

    // Simulate loading delay
    setTimeout(() => {
      setPost(mockPost)
      setIsLoading(false)
    }, 1000)
  }, [params.id])

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: post?.title,
        text: post?.title,
        url: window.location.href,
      })
    } else {
      navigator.clipboard.writeText(window.location.href)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mb-8"></div>
            <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-4"></div>
            <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-8"></div>
            <div className="space-y-4">
              {[...Array(10)].map((_, i) => (
                <div key={i} className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!post) {
    return (
      <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-2xl font-bold mb-4">Post Not Found</h1>
          <p className="text-gray-600 dark:text-gray-300 mb-8">The blog post you're looking for doesn't exist.</p>
          <Link href="/blog">
            <Button>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Blog
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-4xl mx-auto">
        {/* Back Button */}
        <Link href="/blog">
          <Button variant="ghost" className="mb-8 flex items-center space-x-2">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Blog</span>
          </Button>
        </Link>

        {/* Article Header */}
        <div className="mb-8">
          <Badge className="mb-4">{post.category}</Badge>
          <h1 className="text-4xl font-bold mb-4">{post.title}</h1>

          <div className="flex flex-wrap items-center gap-4 text-gray-600 dark:text-gray-300 mb-6">
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4" />
              <span>{new Date(post.date).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4" />
              <span>{post.readTime}</span>
            </div>
            <div className="flex items-center space-x-2">
              <ThumbsUp className="h-4 w-4" />
              <span>{post.likes} likes</span>
            </div>
            <div className="flex items-center space-x-2">
              <MessageSquare className="h-4 w-4" />
              <span>{post.comments} comments</span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Avatar>
                <AvatarImage src={post.authorAvatar || "/placeholder.svg"} />
                <AvatarFallback>
                  <User className="h-4 w-4" />
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold">{post.author}</p>
                <p className="text-sm text-gray-600 dark:text-gray-300">Author</p>
              </div>
            </div>
            <Button variant="outline" onClick={handleShare} className="flex items-center space-x-2 bg-transparent">
              <Share2 className="h-4 w-4" />
              <span>Share</span>
            </Button>
          </div>
        </div>

        <Separator className="mb-8" />

        {/* Article Content */}
        <div className="prose prose-lg dark:prose-invert max-w-none mb-12">
          <div dangerouslySetInnerHTML={{ __html: post.content }} />
        </div>

        {/* Tags */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold mb-4">Tags</h3>
          <div className="flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <Badge key={tag} variant="secondary">
                {tag}
              </Badge>
            ))}
          </div>
        </div>

        <Separator className="mb-8" />

        {/* Author Bio */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start space-x-4">
              <Avatar className="h-16 w-16">
                <AvatarImage src={post.authorAvatar || "/placeholder.svg"} />
                <AvatarFallback>
                  <User className="h-8 w-8" />
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h3 className="text-xl font-semibold mb-2">About {post.author}</h3>
                <p className="text-gray-600 dark:text-gray-300 mb-4">{post.authorBio}</p>
                <div className="flex space-x-4">
                  <Button variant="outline" size="sm">
                    <BookOpen className="h-4 w-4 mr-2" />
                    View All Posts
                  </Button>
                  <Button variant="outline" size="sm">
                    Follow
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
