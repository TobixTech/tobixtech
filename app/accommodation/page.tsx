import { createClient } from "@/lib/supabase/server"
import type { Metadata } from "next"
import AccommodationClient from "./client"

export const metadata: Metadata = {
  title: "Student Accommodation Near FUOYE | Find Rooms in Oye-Ekiti | TobixTech",
  description:
    "Find verified student accommodation near Federal University Oye-Ekiti (FUOYE). Browse listings, check prices, and negotiate with TobixAI for the best deal. Updated regularly by Ikeh Dominion.",
  keywords: [
    "FUOYE accommodation",
    "student hostel Oye-Ekiti",
    "rooms near FUOYE",
    "FUOYE hostel 2025 2026",
    "cheap accommodation Oye-Ekiti",
    "FUOYE student housing",
  ],
  openGraph: {
    title: "Student Accommodation Near FUOYE | TobixTech",
    description: "Find verified rooms near FUOYE and negotiate prices with TobixAI.",
    url: "https://tobixtech.name.ng/accommodation",
  },
  robots: { index: true, follow: true },
}

export default async function AccommodationPage() {
  const supabase = await createClient()
  const { data: accommodations } = await supabase
    .from("accommodations")
    .select("*")
    .eq("is_available", true)
    .order("created_at", { ascending: false })

  return <AccommodationClient accommodations={accommodations ?? []} />
}

const listings = [
  {
    id: 1,
    name: "Green Gate Hostel",
    location: "5 mins walk from FUOYE main gate",
    type: "Self-contain",
    minPrice: 20000,
    maxPrice: 30000,
    amenities: ["Water", "Electricity", "Security", "Wifi"],
    rooms: 3,
    image: "/placeholder.svg?height=200&width=400",
    description: "Clean, well-secured self-contain rooms close to the main gate. Ideal for fresh students.",
  },
  {
    id: 2,
    name: "Sunshine Apartment",
    location: "Behind FUOYE Faculty of Sciences",
    type: "Room & Parlour",
    minPrice: 30000,
    maxPrice: 45000,
    amenities: ["Water", "Electricity", "Kitchen", "Security"],
    rooms: 2,
    image: "/placeholder.svg?height=200&width=400",
    description: "Spacious room and parlour with a personal kitchen. Great for students who prefer more privacy.",
  },
  {
    id: 3,
    name: "Peace Hostel",
    location: "Oye town, 10 mins from FUOYE",
    type: "Single Room",
    minPrice: 12000,
    maxPrice: 18000,
    amenities: ["Water", "Security"],
    rooms: 5,
    image: "/placeholder.svg?height=200&width=400",
    description: "Affordable single rooms in a quiet compound. Shared kitchen and bathroom facilities.",
  },
  {
    id: 4,
    name: "Royal Chambers",
    location: "2 mins from FUOYE Engineering faculty",
    type: "Self-contain",
    minPrice: 25000,
    maxPrice: 38000,
    amenities: ["Water", "Electricity", "Wifi", "Security", "Kitchen"],
    rooms: 1,
    image: "/placeholder.svg?height=200&width=400",
    description: "Modern self-contain with all utilities. Very close to the Engineering and Sciences faculties.",
  },
]

const amenityIcons: Record<string, React.ReactNode> = {
  Water: <Droplets className="h-3 w-3" />,
  Electricity: <Zap className="h-3 w-3" />,
  Wifi: <Wifi className="h-3 w-3" />,
  Security: <Shield className="h-3 w-3" />,
  Kitchen: <Home className="h-3 w-3" />,
}

type Message = { role: "ai" | "user"; text: string; code?: string }

const SYSTEM_PROMPT = `You are FUOYE Accommodation AI — a helpful assistant that helps students find and negotiate accommodation near Federal University Oye-Ekiti (FUOYE) in Oye-Ekiti, Ekiti State, Nigeria.

Your job:
1. Ask the student their budget per month in Naira
2. Suggest matching listings from this data:
${JSON.stringify(listings.map((l) => ({ name: l.name, location: l.location, type: l.type, minPrice: l.minPrice, maxPrice: l.maxPrice, amenities: l.amenities })), null, 2)}
3. Negotiate on behalf of the student — you can go as low as the minPrice but never below it
4. When a deal is agreed, generate a 6-character alphanumeric agreement code starting with "FX-" (e.g. FX-4823)
5. Tell the student to share the code with the landlord on WhatsApp for verification
6. Be friendly, concise, and helpful. Use Naira (₦) for all prices.
7. You cannot go below the minPrice for any listing.`

export default function AccommodationPage() {
  const [search, setSearch] = useState("")
  const [chatOpen, setChatOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "ai",
      text: "Hi! I'm your FUOYE accommodation assistant powered by Groq AI. What's your monthly budget in Naira? I'll find the best options near campus for you.",
    },
  ])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)

  const filteredListings = listings.filter(
    (l) =>
      l.name.toLowerCase().includes(search.toLowerCase()) ||
      l.location.toLowerCase().includes(search.toLowerCase()) ||
      l.type.toLowerCase().includes(search.toLowerCase())
  )

  async function sendMessage() {
    if (!input.trim() || loading) return
    const userMsg = input.trim()
    setInput("")
    setMessages((prev) => [...prev, { role: "user", text: userMsg }])
    setLoading(true)

    try {
      const res = await fetch("/api/accommodation/negotiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, { role: "user", text: userMsg }],
          systemPrompt: SYSTEM_PROMPT,
        }),
      })

      if (!res.ok) throw new Error("Failed to get response")

      const reader = res.body?.getReader()
      const decoder = new TextDecoder()
      let aiText = ""

      setMessages((prev) => [...prev, { role: "ai", text: "" }])

      while (reader) {
        const { done, value } = await reader.read()
        if (done) break
        aiText += decoder.decode(value, { stream: true })
        setMessages((prev) => {
          const updated = [...prev]
          updated[updated.length - 1] = { role: "ai", text: aiText }
          return updated
        })
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "ai", text: "Sorry, I had trouble connecting. Please try again in a moment." },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#080d17] text-white pt-20">
      {/* Header */}
      <section className="py-16 px-4 md:px-12 lg:px-24 bg-[#0c1220]">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-px w-8 bg-cyan-400" />
            <span className="text-cyan-400 text-xs font-semibold tracking-widest uppercase">Near FUOYE Campus</span>
          </div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3">
              <h1 className="text-3xl md:text-4xl font-bold">
                Find Accommodation{" "}
                <span className="text-cyan-400">Near FUOYE</span>
              </h1>
              <p className="text-gray-400 text-sm max-w-lg">
                Browse verified rooms and hostels. Use our AI assistant to negotiate the best price and get
                a unique agreement code for your landlord.
              </p>
            </div>
            <Button
              onClick={() => setChatOpen(true)}
              className="bg-cyan-400 hover:bg-cyan-300 text-[#080d17] font-bold rounded-xl shadow-lg shadow-cyan-400/20 shrink-0"
            >
              <Bot className="mr-2 h-4 w-4" />
              Negotiate with AI
            </Button>
          </div>

          <div className="mt-8 relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, location, or type..."
              className="pl-10 bg-[#0f1929] border-white/10 text-white placeholder:text-gray-600 focus:border-cyan-400/50 rounded-xl"
            />
          </div>
        </div>
      </section>

      {/* Listings */}
      <section className="py-12 px-4 md:px-12 lg:px-24">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
            {filteredListings.map((listing) => (
              <Card
                key={listing.id}
                className="bg-[#0f1929] border border-white/8 hover:border-cyan-400/30 transition-all duration-200 overflow-hidden"
              >
                <div className="h-44 overflow-hidden bg-[#0c1220]">
                  <img
                    src={listing.image}
                    alt={`${listing.name} - accommodation near FUOYE`}
                    className="w-full h-full object-cover opacity-60"
                  />
                </div>
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-white text-base">{listing.name}</h3>
                      <div className="flex items-center gap-1.5 text-xs text-gray-400 mt-1">
                        <MapPin className="h-3 w-3 text-cyan-400" />
                        {listing.location}
                      </div>
                    </div>
                    <Badge className="bg-cyan-400/10 text-cyan-400 border border-cyan-400/20 text-xs shrink-0">
                      {listing.type}
                    </Badge>
                  </div>

                  <p className="text-xs text-gray-400 leading-relaxed">{listing.description}</p>

                  <div className="flex flex-wrap gap-2">
                    {listing.amenities.map((a) => (
                      <span
                        key={a}
                        className="flex items-center gap-1 text-xs text-gray-300 bg-white/5 border border-white/8 px-2 py-1 rounded-lg"
                      >
                        {amenityIcons[a]}
                        {a}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/8">
                    <div>
                      <div className="text-xs text-gray-500">Price range</div>
                      <div className="text-sm font-semibold text-cyan-400">
                        ₦{listing.minPrice.toLocaleString()} – ₦{listing.maxPrice.toLocaleString()}
                        <span className="text-gray-500 font-normal">/month</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className="bg-green-400/10 text-green-400 border-green-400/20 text-xs border">
                        {listing.rooms} room{listing.rooms !== 1 ? "s" : ""} left
                      </Badge>
                      <Button
                        size="sm"
                        onClick={() => setChatOpen(true)}
                        className="bg-cyan-400/15 text-cyan-400 border border-cyan-400/25 hover:bg-cyan-400/25 rounded-xl text-xs"
                      >
                        Negotiate <ChevronRight className="ml-1 h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredListings.length === 0 && (
            <div className="text-center py-16 space-y-3">
              <Home className="h-12 w-12 text-gray-600 mx-auto" />
              <p className="text-gray-400">No listings found for that search.</p>
              <Button
                variant="outline"
                onClick={() => setSearch("")}
                className="border-white/15 text-white hover:bg-white/5 bg-transparent rounded-xl"
              >
                Clear Search
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Verification info */}
      <section className="py-12 px-4 md:px-12 lg:px-24 bg-[#0c1220]">
        <div className="max-w-3xl mx-auto text-center space-y-4">
          <h3 className="text-lg font-semibold">How the Agreement Code Works</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            {[
              {
                step: "1",
                title: "Negotiate with AI",
                desc: "Chat with our AI to find and agree on a price within the landlord's set range",
              },
              {
                step: "2",
                title: "Get Your Code",
                desc: "Receive a unique agreement code (e.g. FX-7821) that confirms your negotiated terms",
              },
              {
                step: "3",
                title: "Share on WhatsApp",
                desc: "Send the code to the landlord. They verify it in our system to confirm the agreement",
              },
            ].map((s) => (
              <div
                key={s.step}
                className="bg-[#0f1929] border border-white/8 rounded-2xl p-5 space-y-2 text-left"
              >
                <div className="w-7 h-7 rounded-full bg-cyan-400/15 flex items-center justify-center text-cyan-400 text-xs font-bold">
                  {s.step}
                </div>
                <div className="font-semibold text-white text-sm">{s.title}</div>
                <div className="text-xs text-gray-400 leading-relaxed">{s.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Chat panel */}
      {chatOpen && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div
            id="ai-chat"
            className="bg-[#0f1929] border border-cyan-400/20 rounded-3xl w-full max-w-lg flex flex-col"
            style={{ maxHeight: "85vh" }}
          >
            {/* Chat header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-cyan-400/15 flex items-center justify-center">
                  <Bot className="h-5 w-5 text-cyan-400" />
                </div>
                <div>
                  <div className="font-semibold text-white text-sm">FUOYE Accommodation AI</div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
                    <span className="text-xs text-green-400">Powered by Groq</span>
                  </div>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setChatOpen(false)}
                className="text-gray-400 hover:text-white hover:bg-white/10 rounded-xl w-8 h-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
              {messages.map((msg, i) => (
                <div key={i} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : ""}`}>
                  {msg.role === "ai" && (
                    <div className="w-7 h-7 rounded-full bg-cyan-400/15 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="h-3.5 w-3.5 text-cyan-400" />
                    </div>
                  )}
                  <div
                    className={`rounded-2xl px-4 py-2.5 text-xs leading-relaxed max-w-[85%] whitespace-pre-wrap ${
                      msg.role === "ai"
                        ? "bg-white/5 text-gray-300 rounded-tl-sm"
                        : "bg-cyan-400/15 border border-cyan-400/25 text-cyan-100 rounded-tr-sm"
                    }`}
                  >
                    {msg.text}
                    {!msg.text && loading && i === messages.length - 1 && (
                      <span className="inline-flex gap-1">
                        <span className="w-1 h-1 rounded-full bg-cyan-400 animate-bounce [animation-delay:0ms]" />
                        <span className="w-1 h-1 rounded-full bg-cyan-400 animate-bounce [animation-delay:150ms]" />
                        <span className="w-1 h-1 rounded-full bg-cyan-400 animate-bounce [animation-delay:300ms]" />
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Input */}
            <div className="p-4 border-t border-white/10">
              <div className="flex gap-2">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
                  placeholder="Type your message..."
                  disabled={loading}
                  className="bg-white/5 border-white/10 text-white placeholder:text-gray-600 focus:border-cyan-400/50 rounded-xl text-xs"
                />
                <Button
                  onClick={sendMessage}
                  disabled={loading || !input.trim()}
                  className="bg-cyan-400 hover:bg-cyan-300 text-[#080d17] rounded-xl w-9 h-9 p-0 shrink-0"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex items-center justify-between mt-2">
                <p className="text-xs text-gray-600">Press Enter to send</p>
                <a
                  href={process.env.NEXT_PUBLIC_WHATSAPP_GROUP_URL || "https://wa.me"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-xs text-green-400 hover:text-green-300"
                >
                  <Phone className="h-3 w-3" /> WhatsApp
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
