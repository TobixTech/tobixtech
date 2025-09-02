import Link from "next/link"
import { Code, Mail, Phone, MapPin } from "lucide-react"

export function Footer() {
  return (
    <footer className="bg-muted/50 border-t">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Code className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold">TobixTech</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Professional web development and digital marketing training platform.
            </p>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h3 className="font-semibold">Quick Links</h3>
            <div className="space-y-2">
              <Link href="/about" className="block text-sm text-muted-foreground hover:text-foreground">
                About
              </Link>
              <Link href="/courses" className="block text-sm text-muted-foreground hover:text-foreground">
                Courses
              </Link>
              <Link href="/projects" className="block text-sm text-muted-foreground hover:text-foreground">
                Projects
              </Link>
              <Link href="/contact" className="block text-sm text-muted-foreground hover:text-foreground">
                Contact
              </Link>
            </div>
          </div>

          {/* Courses */}
          <div className="space-y-4">
            <h3 className="font-semibold">Popular Courses</h3>
            <div className="space-y-2">
              <Link
                href="/courses/google-ads-mastery"
                className="block text-sm text-muted-foreground hover:text-foreground"
              >
                Google Ads Mastery
              </Link>
              <Link
                href="/courses/facebook-ads-pro"
                className="block text-sm text-muted-foreground hover:text-foreground"
              >
                Facebook Ads Pro
              </Link>
              <Link
                href="/courses/web-development"
                className="block text-sm text-muted-foreground hover:text-foreground"
              >
                Web Development
              </Link>
              <Link href="/courses/react-nextjs" className="block text-sm text-muted-foreground hover:text-foreground">
                React & Next.js
              </Link>
            </div>
          </div>

          {/* Contact */}
          <div className="space-y-4">
            <h3 className="font-semibold">Contact Info</h3>
            <div className="space-y-2">
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <Mail className="w-4 h-4" />
                <span>tobixtech@gmail.com</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <Phone className="w-4 h-4" />
                <span>+1 (555) 123-4567</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <MapPin className="w-4 h-4" />
                <span>Remote Worldwide</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t mt-8 pt-8 text-center text-sm text-muted-foreground">
          <p>&copy; 2024 TobixTech. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}
