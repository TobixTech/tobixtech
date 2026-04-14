"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Home,
  MapPin,
  MessageCircle,
  X,
  Bot,
  Send,
  Copy,
  CheckCheck,
  Search,
  Filter,
} from "lucide-react"
import { useChat } from "@ai-sdk/react"

const listings = [
  {
    id: "ACC001",
    name: "Mama Bisi Hostel",
    type: "Self-contain",
    location: "5 mins walk from FUOYE main gate",
    price: "₦15,000 – ₦22,000/month",
    features: ["Running water", "Pre-paid meter", "Security", "Indoor kitchen"],
    availability: "available",
    rooms: 4,
  },
  {
    id: "ACC002",
    name: "Green Valley Lodge",
    type: "Single room",
    location: "Oye town, 10 mins from campus",
    price: "₦12,000 – ₦18,000/month",
    features: ["Running water", "Security", "Shared bathroom"],
    availability: "available",
    rooms: 6,
  },
  {
    id: "ACC003",
    name: "Sunrise Student Hostel",
    type: "Self-contain with kitchen",
    location: "3 mins walk from FUOYE gate",
    price: "₦18,000 – ₦28,000/month",
    features: ["Running water", "Pre-paid meter", "Security", "Kitchen", "Veranda"],
    availability: "available",
    rooms: 2,
  },
  {
    id: "ACC004",
    name: "Faith Student Lodge",
    type: "Room sharing (2 persons)",
    location: "Behind FUOYE main campus",
    price: "₦10,000 – ₦16,000/month",
    features: ["Running water", "Shared bathroom", "Security"],
    availability: "available",
    rooms: 8,
  },
  {
    id: "ACC005",
    name: "Comfort Suites FUOYE",
    type: "Mini flat",
    location: "Oye-Ekiti, 7 mins from campus",
    price: "₦25,000 – ₦40,000/month",
    features: ["Running water", "Pre-paid meter", "Security", "Sitting room", "Kitchen", "Car park"],
    availability: "few_left",
    rooms: 1,
  },
]

function AgreementCodeDisplay({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = () => {
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div className="mt-2 bg-cyan-950/60 border border-cyan-500/30 rounded-xl p-3">
      <div className="text-cyan-400 text-xs font-semibold mb-1">Agreement Code</div>
      <div className="flex items-center gap-2">
        <code className="text-cyan-300 text-xs flex-1 break-all">{code}</code>
        <button onClick={handleCopy} className="text-slate-400 hover:text-cyan-400 flex-shrink-0">
          {copied ? <CheckCheck className="h-4 w-4 text-teal-400" /> : <Copy className="h-4 w-4" />}
        </button>
      </div>
      <div className="text-slate-500 text-xs mt-2">
        Share this code with the landlord on WhatsApp to confirm your agreement.
      </div>
    </div>
  )
}

function renderMessageContent(content: string) {
  const codeMatch = content.match(/AGREEMENT_CODE:(FUOYE-[^:]+):END/)
  if (!codeMatch) return <p className="text-sm leading-relaxed">{content}</p>

  const cleanContent = content.replace(/AGREEMENT_CODE:[^:]+:END/, "").trim()
  return (
    <div>
      <p className="text-sm leading-relaxed">{cleanContent}</p>
      <AgreementCodeDisplay code={codeMatch[1]} />
    </div>
  )
}

function AccommodationChat({
  listingId,
  listingName,
  onClose,
}: {
  listingId: string
  listingName: string
  onClose: () => void
}) {
  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
    api: "/api/accommodation/negotiate",
    body: { listingId },
    initialMessages: [
      {
        id: "welcome",
        role: "assistant",
        content: `Hi! I am here to help you negotiate the best price for ${listingName}. What is your budget per month?`,
      },
    ],
  })

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-slate-900 rounded-3xl border border-slate-700 overflow-hidden shadow-2xl flex flex-col max-h-[80vh]">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-700 bg-slate-800">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-500 to-teal-500 flex items-center justify-center flex-shrink-0">
            <Bot className="h-5 w-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-white font-semibold text-sm truncate">FUOYE Accommodation AI</div>
            <div className="text-slate-400 text-xs truncate">{listingName}</div>
          </div>
          <Badge className="bg-teal-500/20 text-teal-400 border-0 text-xs">Groq</Badge>
          <button onClick={onClose} className="text-slate-400 hover:text-white ml-1">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m) => (
            <div key={m.id} className={`flex gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              {m.role === "assistant" && (
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-cyan-500 to-teal-500 flex items-center justify-center flex-shrink-0 mt-1">
                  <Bot className="h-3.5 w-3.5 text-white" />
                </div>
              )}
              <div
                className={`max-w-[78%] rounded-2xl px-4 py-3 ${
                  m.role === "user"
                    ? "bg-cyan-600 text-white rounded-tr-none"
                    : "bg-slate-800 text-slate-200 rounded-tl-none"
                }`}
              >
                {renderMessageContent(m.content)}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex gap-3">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-cyan-500 to-teal-500 flex items-center justify-center flex-shrink-0">
                <Bot className="h-3.5 w-3.5 text-white" />
              </div>
              <div className="bg-slate-800 rounded-2xl rounded-tl-none px-4 py-3">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <form onSubmit={handleSubmit} className="p-4 border-t border-slate-700">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={handleInputChange}
              placeholder="Type your message..."
              className="flex-1 bg-slate-800 border-slate-600 text-white placeholder:text-slate-500 focus-visible:ring-cyan-500"
            />
            <Button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="bg-cyan-500 hover:bg-cyan-600 text-white border-0 px-3"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function AccommodationPage() {
  const [activeListing, setActiveListing] = useState<{ id: string; name: string } | null>(null)
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState("all")

  const filtered = listings.filter((l) => {
    const matchesSearch =
      l.name.toLowerCase().includes(search.toLowerCase()) ||
      l.location.toLowerCase().includes(search.toLowerCase()) ||
      l.type.toLowerCase().includes(search.toLowerCase())
    if (filter === "available") return matchesSearch && l.availability === "available"
    if (filter === "few_left") return matchesSearch && l.availability === "few_left"
    return matchesSearch
  })

  return (
    <main className="min-h-screen bg-white dark:bg-slate-950">
      {/* Hero */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-cyan-950 via-slate-900 to-teal-950 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-cyan-500/15 via-transparent to-transparent" />
        <div className="relative max-w-4xl mx-auto text-center space-y-6">
          <Badge className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">Student Accommodation</Badge>
          <h1 className="text-4xl sm:text-5xl font-bold text-white text-balance">
            Find your home near{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-400">FUOYE</span>
          </h1>
          <p className="text-slate-400 max-w-xl mx-auto text-lg leading-relaxed">
            Browse verified hostels and self-contains near Federal University Oye-Ekiti. Use our AI to negotiate the
            best price — then confirm with a secure agreement code.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search by name, location, type..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 bg-slate-800/60 border-slate-600 text-white placeholder:text-slate-400 focus-visible:ring-cyan-500"
              />
            </div>
            <div className="flex gap-2">
              {["all", "available", "few_left"].map((f) => (
                <Button
                  key={f}
                  size="sm"
                  variant={filter === f ? "default" : "outline"}
                  onClick={() => setFilter(f)}
                  className={
                    filter === f
                      ? "bg-cyan-500 hover:bg-cyan-600 text-white border-0"
                      : "border-slate-600 text-slate-300 hover:bg-slate-700 bg-transparent"
                  }
                >
                  {f === "all" ? "All" : f === "available" ? "Available" : "Few Left"}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-2 mb-6">
            <Filter className="h-4 w-4 text-cyan-500" />
            <span className="text-slate-700 dark:text-slate-300 font-semibold text-sm">How AI Negotiation Works</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            {[
              { step: "1", text: "Browse available listings below" },
              { step: "2", text: 'Click "Negotiate with AI" on any listing' },
              { step: "3", text: "Chat with AI to agree on your price" },
              { step: "4", text: "Get code — send to landlord on WhatsApp" },
            ].map((item) => (
              <div key={item.step} className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-cyan-500/20 text-cyan-500 flex items-center justify-center font-bold text-sm flex-shrink-0">
                  {item.step}
                </div>
                <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Listings */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {filtered.length} Listing{filtered.length !== 1 ? "s" : ""} Found
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filtered.map((listing) => (
              <Card
                key={listing.id}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-cyan-400 dark:hover:border-cyan-500 transition-all duration-300 hover:shadow-lg hover:shadow-cyan-500/10"
              >
                <CardContent className="p-6 flex flex-col gap-4 h-full">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-teal-500 flex items-center justify-center flex-shrink-0">
                        <Home className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <h3 className="text-slate-900 dark:text-white font-bold text-sm">{listing.name}</h3>
                        <div className="text-slate-500 text-xs">{listing.type}</div>
                      </div>
                    </div>
                    <Badge
                      className={`text-xs border-0 flex-shrink-0 ${
                        listing.availability === "available"
                          ? "bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400"
                          : "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400"
                      }`}
                    >
                      {listing.availability === "available" ? "Available" : `${listing.rooms} room left`}
                    </Badge>
                  </div>

                  {/* Location */}
                  <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    <MapPin className="h-3.5 w-3.5 text-cyan-500 flex-shrink-0" />
                    <span className="text-xs">{listing.location}</span>
                  </div>

                  {/* Price */}
                  <div className="bg-cyan-50 dark:bg-cyan-900/20 rounded-xl px-4 py-3">
                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Price Range</div>
                    <div className="text-cyan-700 dark:text-cyan-400 font-bold">{listing.price}</div>
                    <div className="text-xs text-slate-400 mt-0.5">AI can negotiate within this range</div>
                  </div>

                  {/* Features */}
                  <div className="flex flex-wrap gap-1.5">
                    {listing.features.map((f) => (
                      <span
                        key={f}
                        className="bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs px-2 py-0.5 rounded-full"
                      >
                        {f}
                      </span>
                    ))}
                  </div>

                  {/* CTA */}
                  <Button
                    onClick={() => setActiveListing({ id: listing.id, name: listing.name })}
                    className="mt-auto bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-600 hover:to-teal-600 text-white border-0 w-full"
                  >
                    <MessageCircle className="mr-2 h-4 w-4" />
                    Negotiate with AI
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {filtered.length === 0 && (
            <div className="text-center py-20">
              <Home className="h-12 w-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
              <h3 className="text-slate-900 dark:text-white font-semibold mb-2">No listings found</h3>
              <p className="text-slate-500 text-sm">Try adjusting your search or filters</p>
            </div>
          )}
        </div>
      </section>

      {/* Chat modal */}
      {activeListing && (
        <AccommodationChat
          listingId={activeListing.id}
          listingName={activeListing.name}
          onClose={() => setActiveListing(null)}
        />
      )}
    </main>
  )
}
