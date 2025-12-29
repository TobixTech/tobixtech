"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Calendar, Clock, ArrowLeft, Share2, BookOpen, ThumbsUp, Twitter, Facebook, Linkedin } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface BlogPost {
  id: string
  title: string
  excerpt: string
  content: string
  author: string
  date: string
  readTime: string
  category: string
  tags: string[]
  featured: boolean
}

const mockBlogPost: BlogPost = {
  id: "1",
  title: "The Future of Web Development: Trends to Watch in 2024",
  excerpt:
    "Explore the latest trends shaping the web development landscape, from AI integration to new frameworks and tools.",
  content: `
    <h2>Introduction</h2>
    <p>The web development landscape is constantly evolving, and 2024 promises to bring exciting new trends and technologies that will shape how we build and interact with web applications. In this comprehensive guide, we'll explore the most significant trends that developers should be aware of.</p>

    <h2>1. AI-Powered Development Tools</h2>
    <p>Artificial Intelligence is revolutionizing the way we write code. From GitHub Copilot to ChatGPT, AI tools are becoming indispensable for developers. These tools can:</p>
    <ul>
      <li>Generate code snippets and complete functions</li>
      <li>Debug and optimize existing code</li>
      <li>Provide intelligent code suggestions</li>
      <li>Automate repetitive tasks</li>
    </ul>

    <h2>2. WebAssembly (WASM) Adoption</h2>
    <p>WebAssembly continues to gain traction as a way to run high-performance applications in the browser. It enables developers to use languages like Rust, C++, and Go for web development, opening up new possibilities for complex applications.</p>

    <h2>3. Edge Computing and Serverless</h2>
    <p>Edge computing is bringing computation closer to users, reducing latency and improving performance. Combined with serverless architectures, this trend is enabling more responsive and scalable web applications.</p>

    <h2>4. Progressive Web Apps (PWAs) Evolution</h2>
    <p>PWAs continue to bridge the gap between web and native applications. New capabilities and improved browser support are making PWAs more powerful and user-friendly than ever before.</p>

    <h2>5. Web3 and Blockchain Integration</h2>
    <p>While still emerging, Web3 technologies are beginning to influence web development. Decentralized applications (dApps) and blockchain integration are creating new opportunities for developers.</p>

    <h2>Conclusion</h2>
    <p>The future of web development is bright and full of exciting possibilities. By staying informed about these trends and continuously learning new technologies, developers can position themselves for success in the evolving digital landscape.</p>
  `,
  author: "Tobix Technology Team",
  date: "2024-01-15",
  readTime: "5 min read",
  category: "Web Development",
  tags: ["JavaScript", "React", "AI", "Trends", "WebAssembly", "PWA"],
  featured: true,
}

const relatedPosts = [
  {
    id: "2",
    title: "Mastering Facebook Ads: A Complete Guide for Beginners",
    category: "Digital Marketing",
    readTime: "8 min read",
  },
  {
    id: "3",
    title: "Building Responsive Websites with Modern CSS",
    category: "Design",
    readTime: "6 min read",
  },
  {
    id: "4",
    title: "JavaScript ES2024: New Features You Should Know",
    category: "Programming",
    readTime: "7 min read",
  },
]

const mockBlogPostsData: Record<string, BlogPost> = {
  "7": {
    id: "7",
    title: "moBix TV: How Tobix Tech is Revolutionizing Streaming Entertainment",
    excerpt:
      "Discover how Ikeh Dominion and Tobix Technology are building moBix TV, a next-generation streaming platform designed to deliver premium content with innovative technology and user-first features.",
    content: `
      <p>In the rapidly evolving world of digital entertainment, innovation is key to standing out. Meet <strong>moBix TV</strong>, an ambitious streaming platform project developed by <strong>Tobix Technology</strong>, a forward-thinking technology company founded and led by <strong>Ikeh Dominion</strong>. This comprehensive article explores how moBix TV is reshaping the streaming landscape and what makes it a game-changer in digital entertainment.</p>

      <h2>What is moBix TV?</h2>
      <p>moBix TV is a next-generation streaming entertainment platform designed to provide users with an exceptional viewing experience. Built with cutting-edge technology and a user-centric approach, moBix TV combines premium content delivery, intelligent recommendations, and seamless accessibility across all devices.</p>

      <p>At its core, moBix TV is about connecting audiences with content they love while maintaining the highest standards of video quality, security, and user experience. Whether you're into movies, series, documentaries, or live content, moBix TV is engineered to deliver it all with excellence.</p>

      <h2>Tobix Technology: The Driving Force Behind Innovation</h2>
      <p>Behind moBix TV stands <strong>Tobix Technology</strong>, a dynamic technology company dedicated to building innovative solutions. As the development team, Tobix Tech brings years of expertise in:</p>
      <ul>
        <li>Full-stack web and mobile application development</li>
        <li>Cloud infrastructure and scalable systems</li>
        <li>User experience design and interface optimization</li>
        <li>AI-powered personalization and recommendations</li>
        <li>Secure content delivery and DRM integration</li>
      </ul>

      <p>The team's commitment to quality and innovation ensures that moBix TV isn't just another streaming platform—it's a thoughtfully engineered solution designed for modern audiences.</p>

      <h2>Meet Ikeh Dominion: Visionary Founder</h2>
      <p><strong>Ikeh Dominion</strong>, the founder of Tobix Technology, brings a unique vision to the streaming industry. With a passion for technology and entertainment, Ikeh envisioned a platform that could rival established streaming services while maintaining a focus on user satisfaction, content quality, and technological excellence.</p>

      <p>His leadership has shaped Tobix Technology into a company that doesn't just follow trends—it creates them. Under his direction, moBix TV represents the perfect intersection of ambition, innovation, and technical expertise.</p>

      <h2>Key Features and Technology Behind moBix TV</h2>

      <h3>1. Intelligent Content Discovery</h3>
      <p>moBix TV uses advanced algorithms to understand your viewing preferences and recommend content you'll actually enjoy. Machine learning models analyze viewing patterns, ratings, and user behavior to deliver personalized recommendations that keep you engaged.</p>

      <h3>2. Multi-Device Streaming</h3>
      <p>Watch on your smartphone, tablet, desktop, or smart TV with seamless synchronization. moBix TV's cross-platform architecture ensures you can start watching on one device and continue on another without losing your place.</p>

      <h3>3. Premium Video Quality</h3>
      <p>Enjoy content in multiple quality tiers, from HD to 4K, with adaptive streaming technology that adjusts to your internet connection. This ensures smooth playback whether you're on a high-speed connection or using mobile data.</p>

      <h3>4. Secure Content Delivery</h3>
      <p>Tobix Tech has implemented enterprise-grade security measures including Digital Rights Management (DRM), encrypted streaming, and secure user authentication to protect both content and user data.</p>

      <h3>5. Offline Viewing</h3>
      <p>Download your favorite shows and movies to watch offline—perfect for flights, commutes, or areas with limited connectivity.</p>

      <h2>The Technology Stack</h2>
      <p>moBix TV is built on a modern, scalable technology stack that prioritizes performance and reliability:</p>
      <ul>
        <li><strong>Frontend:</strong> React and Next.js for responsive, fast user interfaces</li>
        <li><strong>Backend:</strong> Node.js and microservices architecture for scalability</li>
        <li><strong>Database:</strong> PostgreSQL and Redis for efficient data management</li>
        <li><strong>Infrastructure:</strong> Cloud-based deployment with CDN for global content delivery</li>
        <li><strong>AI/ML:</strong> Machine learning models for personalization and content recommendations</li>
      </ul>

      <h2>Why Choose moBix TV?</h2>
      <p>In a crowded streaming market, moBix TV distinguishes itself through:</p>

      <h3>Innovation First</h3>
      <p>Every feature is designed with users in mind. moBix TV continuously evolves, incorporating user feedback and emerging technologies.</p>

      <h3>Quality Over Quantity</h3>
      <p>Tobix Tech ensures that every piece of content meets quality standards, and the platform's technical infrastructure matches that commitment.</p>

      <h3>Transparent Leadership</h3>
      <p>Under Ikeh Dominion's vision, moBix TV maintains a clear mission: provide exceptional entertainment experiences through technology excellence.</p>

      <h3>Accessibility</h3>
      <p>moBix TV is designed to be accessible to everyone, with features like multiple language support, subtitle options, and adjustable playback speeds.</p>

      <h2>The Future of moBix TV</h2>
      <p>Tobix Technology's roadmap for moBix TV includes exciting features on the horizon:</p>
      <ul>
        <li>Live streaming capabilities with interactive features</li>
        <li>Social viewing and watch-party functionality</li>
        <li>Creator tools for independent content producers</li>
        <li>Advanced parental controls and family profiles</li>
        <li>AI-powered content creation assistance</li>
      </ul>

      <h2>Join the moBix TV Revolution</h2>
      <p>Whether you're a content creator, viewer, or technology enthusiast, moBix TV represents the future of streaming entertainment. Visit <a href="https://mobixtv.online" target="_blank" rel="noopener noreferrer">mobixtv.online</a> to learn more and join the growing community of users experiencing entertainment the moBix way.</p>

      <p>For more information about how Tobix Technology is shaping the future of digital entertainment, check out our <a href="/projects/mobix-tv">dedicated moBix TV project page</a>.</p>

      <h2>Conclusion</h2>
      <p>moBix TV stands as a testament to what's possible when innovation, technology, and vision converge. Under the leadership of Ikeh Dominion, Tobix Technology has created a streaming platform that's not just competitive—it's transformative. As moBix TV continues to grow, it's clear that the future of entertainment is being written right now.</p>

      <p>Experience the difference. Discover moBix TV today.</p>
    `,
    author: "Tobix Technology Team",
    date: "2024-12-29",
    readTime: "8 min read",
    category: "Projects",
    tags: ["moBix TV", "Streaming", "Technology", "Tobix Tech", "Innovation"],
    featured: true,
  },
  "1": mockBlogPost,
}

export default function BlogPostPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [post, setPost] = useState<BlogPost | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [likes, setLikes] = useState(42)
  const [hasLiked, setHasLiked] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      const foundPost = mockBlogPostsData[params.id as string] || mockBlogPost
      setPost(foundPost)
      setIsLoading(false)
    }, 1000)

    return () => clearTimeout(timer)
  }, [params.id])

  const handleLike = () => {
    if (hasLiked) {
      setLikes((prev) => prev - 1)
      setHasLiked(false)
      toast({
        title: "Like removed",
        description: "You've unliked this article.",
      })
    } else {
      setLikes((prev) => prev + 1)
      setHasLiked(true)
      toast({
        title: "Thanks for liking!",
        description: "Your feedback helps us create better content.",
      })
    }
  }

  const handleShare = (platform: string) => {
    const url = window.location.href
    const title = post?.title || ""

    let shareUrl = ""

    switch (platform) {
      case "twitter":
        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`
        break
      case "facebook":
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`
        break
      case "linkedin":
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`
        break
      default:
        navigator.clipboard.writeText(url)
        toast({
          title: "Link copied!",
          description: "The article link has been copied to your clipboard.",
        })
        return
    }

    window.open(shareUrl, "_blank", "width=600,height=400")
  }

  if (isLoading) {
    return (
      <div className="min-h-screen py-16 px-4 md:px-12 lg:px-24">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded mb-4"></div>
            <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded mb-6"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-8"></div>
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
          <BookOpen className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-4">Article Not Found</h1>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            The article you're looking for doesn't exist or has been removed.
          </p>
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
          <Button variant="ghost" className="mb-8 bg-transparent">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Blog
          </Button>
        </Link>

        {/* Article Header */}
        <article className="mb-12">
          <header className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Badge variant="secondary">{post.category}</Badge>
              {post.featured && <Badge className="bg-yellow-500 text-yellow-900">Featured</Badge>}
            </div>

            <h1 className="text-4xl font-bold mb-4 leading-tight">{post.title}</h1>

            <p className="text-xl text-gray-600 dark:text-gray-300 mb-6">{post.excerpt}</p>

            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center space-x-6 text-sm text-gray-500">
                <div className="flex items-center">
                  <Avatar className="h-8 w-8 mr-2">
                    <AvatarImage src="/placeholder-user.jpg" alt={post.author} />
                    <AvatarFallback>
                      {post.author
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </AvatarFallback>
                  </Avatar>
                  <span>{post.author}</span>
                </div>
                <div className="flex items-center">
                  <Calendar className="h-4 w-4 mr-1" />
                  {new Date(post.date).toLocaleDateString()}
                </div>
                <div className="flex items-center">
                  <Clock className="h-4 w-4 mr-1" />
                  {post.readTime}
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLike}
                  className={`${hasLiked ? "text-red-500" : "text-gray-500"} hover:text-red-500`}
                >
                  <ThumbsUp className={`h-4 w-4 mr-1 ${hasLiked ? "fill-current" : ""}`} />
                  {likes}
                </Button>

                <Button variant="ghost" size="sm" onClick={() => handleShare("copy")}>
                  <Share2 className="h-4 w-4 mr-1" />
                  Share
                </Button>
              </div>
            </div>
          </header>

          <Separator className="mb-8" />

          {/* Article Content */}
          <div
            className="prose prose-lg dark:prose-invert max-w-none"
            dangerouslySetInnerHTML={{ __html: post.content }}
          />

          {/* Tags */}
          <div className="mt-8 pt-8 border-t">
            <h3 className="text-lg font-semibold mb-4">Tags</h3>
            <div className="flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <Badge key={tag} variant="outline">
                  {tag}
                </Badge>
              ))}
            </div>
          </div>

          {/* Share Buttons */}
          <div className="mt-8 pt-8 border-t">
            <h3 className="text-lg font-semibold mb-4">Share this article</h3>
            <div className="flex space-x-4">
              <Button variant="outline" size="sm" onClick={() => handleShare("twitter")} className="bg-transparent">
                <Twitter className="h-4 w-4 mr-2" />
                Twitter
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleShare("facebook")} className="bg-transparent">
                <Facebook className="h-4 w-4 mr-2" />
                Facebook
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleShare("linkedin")} className="bg-transparent">
                <Linkedin className="h-4 w-4 mr-2" />
                LinkedIn
              </Button>
            </div>
          </div>
        </article>

        {/* Related Articles */}
        <section>
          <h2 className="text-2xl font-bold mb-6">Related Articles</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedPosts.map((relatedPost) => (
              <Card key={relatedPost.id} className="card-hover group">
                <CardContent className="p-6">
                  <Badge variant="secondary" className="mb-3">
                    {relatedPost.category}
                  </Badge>
                  <h3 className="font-semibold mb-2 group-hover:text-blue-500 transition-colors">
                    <Link href={`/blog/${relatedPost.id}`}>{relatedPost.title}</Link>
                  </h3>
                  <div className="flex items-center text-sm text-gray-500">
                    <Clock className="h-4 w-4 mr-1" />
                    {relatedPost.readTime}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
