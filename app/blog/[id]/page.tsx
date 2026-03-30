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
  "8": {
    id: "8",
    title: "FrixTalk: Revolutionizing Mental Wellness Through Technology",
    excerpt:
      "Discover how FrixTalk is transforming mental health support with a community-driven platform that combines innovative technology with genuine human connection.",
    content: `
      <p>Mental health challenges affect millions worldwide, yet stigma, cost, and lack of access prevent many from seeking help. In response to this critical need, <strong>Tobix Tech</strong> has launched <strong>FrixTalk</strong>, a revolutionary mental wellness communication platform that combines cutting-edge technology with genuine human connection. Led by visionary entrepreneur <strong>Ikeh Dominion</strong>, FrixTalk represents a new era in mental health support.</p>

      <h2>The Mental Health Crisis We're Solving</h2>
      <p>Today's world faces an unprecedented mental health crisis. According to recent research:</p>
      <ul>
        <li>Over 1 billion people worldwide experience mental health disorders</li>
        <li>Many struggle to find affordable, accessible support</li>
        <li>Stigma continues to prevent people from seeking help</li>
        <li>Isolation has increased dramatically, especially post-pandemic</li>
      </ul>
      <p>FrixTalk addresses these challenges head-on by creating a safe, accessible, stigma-free platform where people can express themselves and find meaningful support.</p>

      <h2>What is FrixTalk?</h2>
      <p>FrixTalk is a mental wellness communication platform with a simple but powerful mission: "Pour your heart out. Be heard. Feel lighter."</p>
      <p>The platform enables users to:</p>
      <ul>
        <li>Express themselves freely without judgment</li>
        <li>Connect with supportive communities</li>
        <li>Access wellness resources and guided conversations</li>
        <li>Find real human connection with others who understand</li>
      </ul>

      <h2>Tobix Tech: The Technology Behind the Mission</h2>
      <p>Under the leadership of Ikeh Dominion, Tobix Tech has engineered FrixTalk with the latest technology to ensure:</p>
      <ul>
        <li><strong>Security:</strong> Enterprise-grade encryption and data protection</li>
        <li><strong>Scalability:</strong> Infrastructure built to support millions of users</li>
        <li><strong>Accessibility:</strong> Designed for all users, across all devices</li>
        <li><strong>Performance:</strong> Lightning-fast, real-time communication</li>
        <li><strong>Privacy:</strong> Complete control over personal data</li>
      </ul>

      <h2>Core Features</h2>

      <h3>Safe Expression Zone</h3>
      <p>FrixTalk provides a judgment-free environment where users can share their thoughts, feelings, and experiences without fear of stigma or criticism. Every conversation is protected by robust privacy controls.</p>

      <h3>Community Support Network</h3>
      <p>Connect with others facing similar challenges. Build meaningful relationships with people who understand what you're going through. Share experiences, offer support, and grow together.</p>

      <h3>Wellness Tools & Resources</h3>
      <p>Access guided conversations, journaling prompts, wellness tips, and educational resources. FrixTalk provides tools designed by mental health professionals to support your wellbeing journey.</p>

      <h3>Real-Time Connection</h3>
      <p>Receive instant notifications, real-time messaging, and immediate support when you need it. FrixTalk keeps you connected to your support network 24/7.</p>

      <h3>Privacy-First Design</h3>
      <p>Your data is yours alone. FrixTalk uses end-to-end encryption, anonymous options, and gives you complete control over what you share and with whom.</p>

      <h2>Technology Stack</h2>
      <p>FrixTalk is built on a modern, secure technology foundation:</p>
      <ul>
        <li><strong>Frontend:</strong> React and React Native for responsive, cross-platform UX</li>
        <li><strong>Backend:</strong> Secure microservices architecture</li>
        <li><strong>Communication:</strong> Real-time messaging with WebSocket technology</li>
        <li><strong>Security:</strong> End-to-end encryption, secure authentication</li>
        <li><strong>Infrastructure:</strong> Cloud-based, scalable, globally distributed</li>
      </ul>

      <h2>Ikeh Dominion's Vision</h2>
      <p>Founder and CEO Ikeh Dominion envisions a world where mental health support is accessible, affordable, and free from stigma. His leadership has transformed Tobix Tech into a force for good in the mental wellness space.</p>
      <p>"FrixTalk isn't just about technology," Ikeh explains. "It's about human connection. We've built a platform that respects privacy, honors dignity, and creates spaces where people feel truly heard. That's the future of mental wellness."</p>

      <h2>Impact and Vision</h2>
      <p>FrixTalk aims to:</p>
      <ul>
        <li>Provide accessible mental health support to millions worldwide</li>
        <li>Reduce stigma around mental health conversations</li>
        <li>Create supportive communities that foster healing and growth</li>
        <li>Demonstrate that technology can serve human wellbeing</li>
        <li>Advocate for mental health as a fundamental right</li>
      </ul>

      <h2>Why FrixTalk Stands Out</h2>

      <h3>Human-Centered Design</h3>
      <p>Unlike platforms focused purely on profit, FrixTalk prioritizes user wellbeing at every step. Every feature is designed with mental health professionals and users in mind.</p>

      <h3>Community-Driven</h3>
      <p>FrixTalk isn't a one-way service—it's a community. Users support each other, share experiences, and grow together. This peer support is scientifically proven to aid mental health recovery.</p>

      <h3>Privacy and Autonomy</h3>
      <p>Your data belongs to you. FrixTalk respects your autonomy with optional anonymity, granular privacy controls, and transparent data practices.</p>

      <h3>Accessibility</h3>
      <p>FrixTalk is designed for everyone. Whether you're dealing with anxiety, depression, stress, grief, or simply seeking connection, there's a place for you on FrixTalk.</p>

      <h2>Getting Started with FrixTalk</h2>
      <p>Ready to pour your heart out and feel lighter? Visiting <a href="https://frixtalk.space" target="_blank" rel="noopener noreferrer">frixtalk.space</a> to:</p>
      <ul>
        <li>Create your account (with optional anonymity)</li>
        <li>Join supportive communities</li>
        <li>Access wellness resources</li>
        <li>Connect with others and begin your healing journey</li>
      </ul>

      <h2>The Future of Mental Wellness</h2>
      <p>FrixTalk represents the future of mental health support—technology that serves humanity. Tobix Tech continues to innovate, adding features like peer support training, mental health resources, and community events.</p>
      <p>For more about Tobix Tech's mission and projects, visit the <a href="/projects/frixtalk">FrixTalk project page</a> or explore other Tobix Tech innovations.</p>

      <h2>Conclusion</h2>
      <p>FrixTalk is more than an app—it's a movement toward mental wellness accessibility. Under Ikeh Dominion's visionary leadership, Tobix Tech has created a platform where people can truly be heard and feel lighter.</p>
      <p>If you or someone you know is struggling, remember: you're not alone. FrixTalk is here to listen, support, and connect you with a community that cares.</p>
      <p>Pour your heart out. Be heard. Feel lighter. Welcome to FrixTalk.</p>
    `,
    author: "Tobix Technology Team",
    date: "2024-12-30",
    readTime: "10 min read",
    category: "Projects",
    tags: ["FrixTalk", "Mental Health", "Wellness", "Technology", "Community"],
    featured: true,
  },
  "7": {
    id: "7",
    title: "moBix TV: How Tobix Tech is Revolutionizing Streaming Entertainment",
    date: "December 29, 2024",
    author: "Tobix Technology Team",
    readTime: "8 min read",
    category: "Projects",
    featured: true,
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

      <h2>Conclusion</h2>
      <p>moBix TV stands as a testament to what's possible when innovation, technology, and vision converge. Experience the difference. Discover moBix TV today at <a href="https://mobixtv.online" target="_blank" rel="noopener noreferrer">mobixtv.online</a>.</p>
    `,
    tags: ["moBix TV", "Streaming", "Technology", "Tobix Tech", "Innovation"],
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
