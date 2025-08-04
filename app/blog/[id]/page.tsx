"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Calendar, User, Clock, ArrowLeft, Share2, BookOpen } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

interface BlogPost {
  id: string
  title: string
  content: string
  author: string
  date: string
  category: string
  image: string
  readTime: string
}

export default function BlogPostPage() {
  const params = useParams()
  const router = useRouter()
  const [post, setPost] = useState<BlogPost | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Mock blog post data - replace with API call
    const mockPost: BlogPost = {
      id: params.id as string,
      title: "Getting Started with React Hooks: A Complete Guide",
      content: `
        <h2>Introduction to React Hooks</h2>
        <p>React Hooks revolutionized the way we write React components by allowing us to use state and other React features in functional components. In this comprehensive guide, we'll explore the most commonly used hooks and how to implement them effectively.</p>
        
        <h3>What are React Hooks?</h3>
        <p>Hooks are functions that let you "hook into" React state and lifecycle features from function components. They were introduced in React 16.8 and have since become the preferred way to write React components.</p>
        
        <h3>useState Hook</h3>
        <p>The useState hook is the most basic hook that allows you to add state to functional components:</p>
        <pre><code>import React, { useState } from 'react';

function Counter() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <p>You clicked {count} times</p>
      <button onClick={() => setCount(count + 1)}>
        Click me
      </button>
    </div>
  );
}</code></pre>
        
        <h3>useEffect Hook</h3>
        <p>The useEffect hook lets you perform side effects in function components. It serves the same purpose as componentDidMount, componentDidUpdate, and componentWillUnmount combined:</p>
        <pre><code>import React, { useState, useEffect } from 'react';

function Example() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    document.title = \`You clicked \${count} times\`;
  });

  return (
    <div>
      <p>You clicked {count} times</p>
      <button onClick={() => setCount(count + 1)}>
        Click me
      </button>
    </div>
  );
}</code></pre>
        
        <h3>Custom Hooks</h3>
        <p>Custom hooks allow you to extract component logic into reusable functions. A custom hook is a JavaScript function whose name starts with "use" and that may call other hooks:</p>
        <pre><code>import { useState, useEffect } from 'react';

function useCounter(initialValue = 0) {
  const [count, setCount] = useState(initialValue);

  const increment = () => setCount(count + 1);
  const decrement = () => setCount(count - 1);
  const reset = () => setCount(initialValue);

  return { count, increment, decrement, reset };
}</code></pre>
        
        <h3>Best Practices</h3>
        <ul>
          <li>Only call hooks at the top level of your React functions</li>
          <li>Don't call hooks inside loops, conditions, or nested functions</li>
          <li>Use the ESLint plugin for React Hooks to enforce these rules</li>
          <li>Extract custom hooks when you have complex stateful logic</li>
        </ul>
        
        <h3>Conclusion</h3>
        <p>React Hooks provide a powerful way to write cleaner, more reusable components. By mastering useState, useEffect, and custom hooks, you'll be well on your way to writing modern React applications. Remember to follow the rules of hooks and leverage the React DevTools to debug your hook-based components effectively.</p>
      `,
      author: "Ikeh Dominion",
      date: "2024-01-15",
      category: "Web Development",
      image: "/placeholder.jpg",
      readTime: "8 min read",
    }

    setTimeout(() => {
      setPost(mockPost)
      setLoading(false)
    }, 1000)
  }, [params.id])

  if (loading) {
    return (
      <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse space-y-8">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
            <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="space-y-4">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!post) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Post Not Found</h1>
          <Button onClick={() => router.push("/blog")}>Back to Blog</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
      <div className="max-w-4xl mx-auto">
        {/* Back Button */}
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-8 flex items-center space-x-2 hover:bg-gray-100 dark:hover:bg-gray-800"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </Button>

        {/* Article Header */}
        <div className="mb-8">
          <Badge className="mb-4">{post.category}</Badge>
          <h1 className="text-4xl font-bold mb-6">{post.title}</h1>

          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-6 text-gray-600 dark:text-gray-300">
              <div className="flex items-center space-x-2">
                <User className="h-4 w-4" />
                <span>{post.author}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Calendar className="h-4 w-4" />
                <span>{new Date(post.date).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Clock className="h-4 w-4" />
                <span>{post.readTime}</span>
              </div>
            </div>
            <Button variant="outline" size="sm" className="flex items-center space-x-2 bg-transparent">
              <Share2 className="h-4 w-4" />
              <span>Share</span>
            </Button>
          </div>

          {/* Featured Image */}
          <div className="h-64 md:h-96 overflow-hidden rounded-lg mb-8">
            <Image
              src={post.image || "/placeholder.svg"}
              alt={post.title}
              width={800}
              height={400}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Article Content */}
        <div className="prose prose-lg dark:prose-invert max-w-none mb-12">
          <div dangerouslySetInnerHTML={{ __html: post.content }} />
        </div>

        {/* Related Articles */}
        <Card>
          <CardContent className="p-6">
            <h3 className="text-xl font-bold mb-4 flex items-center space-x-2">
              <BookOpen className="h-5 w-5" />
              <span>Related Articles</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Link
                href="/blog/2"
                className="block p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <h4 className="font-semibold mb-2">Facebook Ads Optimization: 10 Proven Strategies</h4>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Discover the top strategies to optimize your Facebook ad campaigns...
                </p>
              </Link>
              <Link
                href="/blog/3"
                className="block p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <h4 className="font-semibold mb-2">The Future of Web Development: Trends to Watch in 2024</h4>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Explore the latest trends shaping the future of web development...
                </p>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
