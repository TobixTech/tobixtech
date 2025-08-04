"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Calendar, User, Search } from "lucide-react"
import Link from "next/link"
import Image from "next/image"

interface BlogPost {
  id: string
  title: string
  excerpt: string
  content: string
  author: string
  date: string
  category: string
  image: string
  readTime: string
}

export default function BlogPage() {
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [loading, setLoading] = useState(true)

  // Mock blog posts - replace with API call
  useEffect(() => {
    const mockPosts: BlogPost[] = [
      {
        id: "1",
        title: "Getting Started with React Hooks: A Complete Guide",
        excerpt:
          "Learn how to use React Hooks to build more efficient and cleaner React applications. This comprehensive guide covers useState, useEffect, and custom hooks.",
        content: "Full blog content here...",
        author: "Ikeh Dominion",
        date: "2024-01-15",
        category: "Web Development",
        image: "/placeholder.jpg",
        readTime: "8 min read",
      },
      {
        id: "2",
        title: "Facebook Ads Optimization: 10 Proven Strategies",
        excerpt:
          "Discover the top strategies to optimize your Facebook ad campaigns for better ROI. Learn from real case studies and expert insights.",
        content: "Full blog content here...",
        author: "Ikeh Dominion",
        date: "2024-01-12",
        category: "Digital Marketing",
        image: "/placeholder.jpg",
        readTime: "12 min read",
      },
      {
        id: "3",
        title: "The Future of Web Development: Trends to Watch in 2024",
        excerpt:
          "Explore the latest trends shaping the future of web development, from AI integration to new JavaScript frameworks.",
        content: "Full blog content here...",
        author: "Ikeh Dominion",
        date: "2024-01-10",
        category: "Technology",
        image: "/placeholder.jpg",
        readTime: "6 min read",
      },
      {
        id: "4",
        title: "Building Responsive Websites with Tailwind CSS",
        excerpt:
          "Master the art of creating beautiful, responsive websites using Tailwind CSS. Tips, tricks, and best practices included.",
        content: "Full blog content here...",
        author: "Ikeh Dominion",
        date: "2024-01-08",
        category: "Web Development",
        image: "/placeholder.jpg",
        readTime: "10 min read",
      },
    ]

    setTimeout(() => {
      setPosts(mockPosts)
      setLoading(false)
    }, 1000)
  }, [])

  const categories = ["all", "Web Development", "Digital Marketing", "Technology"]

  const filteredPosts = posts.filter((post) => {
    const matchesSearch =
      post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.excerpt.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "all" || post.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  if (loading) {
    return (
      <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-8">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="space-y-4">
                  <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">
            Tech <span className="text-blue-500">Blog</span>
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Stay updated with the latest in web development, digital marketing, and technology trends
          </p>
        </div>

        {/* Search and Filter */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search articles..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2">
            {categories.map((category) => (
              <Button
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                onClick={() => setSelectedCategory(category)}
                className="capitalize"
              >
                {category}
              </Button>
            ))}
          </div>
        </div>

        {/* Featured Post */}
        {filteredPosts.length > 0 && (
          <Card className="mb-12 overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-2">
              <div className="h-64 lg:h-auto overflow-hidden">
                <Image
                  src={filteredPosts[0].image || "/placeholder.svg"}
                  alt={filteredPosts[0].title}
                  width={600}
                  height={400}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-8">
                <Badge className="mb-4">{filteredPosts[0].category}</Badge>
                <h2 className="text-2xl font-bold mb-4">
                  <Link href={`/blog/${filteredPosts[0].id}`} className="hover:text-blue-500 transition-colors">
                    {filteredPosts[0].title}
                  </Link>
                </h2>
                <p className="text-gray-600 dark:text-gray-300 mb-4">{filteredPosts[0].excerpt}</p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4 text-sm text-gray-500">
                    <div className="flex items-center space-x-1">
                      <User className="h-4 w-4" />
                      <span>{filteredPosts[0].author}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Calendar className="h-4 w-4" />
                      <span>{new Date(filteredPosts[0].date).toLocaleDateString()}</span>
                    </div>
                    <span>{filteredPosts[0].readTime}</span>
                  </div>
                  <Button asChild variant="outline">
                    <Link href={`/blog/${filteredPosts[0].id}`}>Read More</Link>
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Blog Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredPosts.slice(1).map((post) => (
            <Card key={post.id} className="overflow-hidden hover:shadow-lg transition-shadow duration-300">
              <div className="h-48 overflow-hidden">
                <Image
                  src={post.image || "/placeholder.svg"}
                  alt={post.title}
                  width={400}
                  height={200}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
              <CardContent className="p-6">
                <Badge className="mb-3">{post.category}</Badge>
                <h3 className="text-xl font-bold mb-3">
                  <Link href={`/blog/${post.id}`} className="hover:text-blue-500 transition-colors">
                    {post.title}
                  </Link>
                </h3>
                <p className="text-gray-600 dark:text-gray-300 mb-4 line-clamp-3">{post.excerpt}</p>
                <div className="flex items-center justify-between text-sm text-gray-500">
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-4 w-4" />
                    <span>{new Date(post.date).toLocaleDateString()}</span>
                  </div>
                  <span>{post.readTime}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* No Results */}
        {filteredPosts.length === 0 && (
          <div className="text-center py-12">
            <h3 className="text-xl font-semibold mb-2">No articles found</h3>
            <p className="text-gray-600 dark:text-gray-300">Try adjusting your search or filter criteria</p>
          </div>
        )}
      </div>
    </div>
  )
}
