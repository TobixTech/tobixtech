"use client"

import { uploadMediaFiles,uploadToMediaStorage } from "@/lib/media/client"

import { useEffect, useRef, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { CAMPUSES, getCampus, type CampusId } from "@/lib/fuoye-data"
import { useRouter } from "next/navigation"
import Image from "next/image"
import {
  Home,
  Building2,
  GraduationCap,
  BookOpen,
  Bot,
  LogOut,
  Plus,
  Minus,
  BadgeCheck,
  Pencil,
  Trash2,
  Check,
  X,
  ShieldCheck,
  Newspaper,
  MonitorPlay,
  History,
  Eye,
  EyeOff,
  Star,
  Megaphone,
  Mail,
  Layers,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Send,
  Upload,
  HardDrive,
  MessageCircle,
  RefreshCw,
  FileText,
  Video,
  ImageIcon,
  Loader2,
  Settings,
  Settings2,
  Users,
  UserCheck,
  Link2,
  Heart,
  Users2,
  AlertCircle,
  Phone,
  Search,
  HandCoins,
  Sparkles,
  MapPin,
  CreditCard,
} from "lucide-react"
import { EscrowStaffTab } from "./escrow-staff-tab"
import { AccommodationRequestsTab } from "./accommodation-requests-tab"
import { MergesTab } from "./merges-tab"
import { TalkTab } from "./talk-tab"
import { SecurityTab } from "./security-tab"
import { CutoffMarksTab } from "./cutoff-marks-tab"
import { EmailCampaignsTab } from "./email-campaigns"
import { CommunityTab, type CommunityConfig } from "./community-tab"
import { PaymentReceiptsTab } from "./payment-receipts-tab"
import { LearningLibraryTab } from "./learning-library-tab"
import { StudentFeedbackTab } from "./student-feedback-tab"
import { MediaStorageTab } from "./media-storage-tab"


type Tab =
  | "accommodations"
  | "accommodation_requests"
  | "blog"
  | "courses"
  | "faculties"
  | "departments"
  | "ai_prompts"
  | "agreements"
  | "chat_history"
  | "ads"
  | "partner_applications"
  | "settings"
  | "roommate_matching"
  | "booking_groups"
  | "merges"
  | "escrow"
  | "talk"
  | "security"
  | "cutoff_marks"
  | "email_campaigns"
  | "community"
  | "payment_receipts"
  | "learning_library"
  | "student_feedback"
  | "media_storage"

interface HostelApplication {
  id: string
  applicant_name: string
  applicant_email: string
  applicant_phone: string
  hostel_name: string
  location: string
  type: string
  min_price: number
  max_price: number
  rooms_available: number
  landlord_whatsapp: string
  description: string | null
  amenities: string[]
  image_urls: string[]
  video_url: string | null
  additional_files: string[]
  status: "pending" | "approved" | "rejected"
  admin_notes: string | null
  ai_rules: string | null
  accommodation_id: string | null
  created_at: string
}

interface PartnerMessage {
  id: string
  application_id: string
  sender: "partner" | "admin"
  message: string
  created_at: string
}

interface Accommodation {
  id: string
  name: string
  location: string
  type: string
  min_price: number
  max_price: number
  rooms_available: number
  max_roommates: number
  /**
   * 'solo'   — apartment is for one person only. AI must reject merge requests.
   * 'shared' — apartment is for groups only (2–4). AI must require a roommate count.
   * 'both'   — student can choose; AI asks for clarity before generating a code.
   */
  occupancy_mode: "solo" | "shared" | "both"
  amenities: string[]
  description: string
  image_url: string
  landlord_whatsapp: string
  is_available: boolean
  ai_rules: string | null
  campus: string | null
  area: string | null
  high_transport: boolean | null
  lister_commission: number | null
  payment_provider_override?: "auto" | "korapay" | "bank"
  payment_bank_account_id?: string | null
  }

interface BookingGroupSummary {
  id: string
  group_code: string
  accommodation_id: string | null
  accommodation_name: string | null
  total_price: number
  max_occupants: number
  current_occupants: number
  status: "forming" | "complete" | "paid" | "cancelled" | "expired"
  created_at: string
  updated_at: string
  expires_at: string
  paid_count: number
  total_codes: number
  amount_collected: number
}

interface AgreementSlot {
  id: string
  code: string
  group_id: string | null
  slot_number: number | null
  share_amount: number | null
  payment_status: "unpaid" | "paid" | "refunded" | null
  occupant_name: string | null
  occupant_whatsapp: string | null
  verified_by_name: string | null
  paid_at: string | null
  created_at: string
}

interface RoommateSeeker {
  id: string
  session_id: string
  accommodation_id: string
  accommodation_name: string
  photo_url: string | null
  budget_negotiated: number | null
  bio: string | null
  preferences: Record<string, unknown> | null
  full_name: string
  whatsapp: string
  faculty: string | null
  department: string | null
  level: string | null
  gender: string | null
  tribe: string | null
  religion: string | null
  language: string | null
  open_to_other_tribes: boolean
  open_to_other_religions: boolean
  sleep_schedule: string | null
  study_preference: string | null
  status: "seeking" | "matched" | "expired"
  matched_with: string | null
  match_confirmed_by_user: boolean
  match_confirmed_by_partner: boolean
  admin_matched: boolean
  user_consent: "pending" | "agreed" | "disagreed" | null
  partner_consent: "pending" | "agreed" | "disagreed" | null
  match_proposed_by: string | null
  created_at: string
}

interface BlogPost {
  id: string
  title: string
  slug: string
  excerpt: string
  content: string
  cover_image_url: string
  tags: string[]
  published: boolean
  views: number
  created_at: string
}

interface Course {
  id: string
  title: string
  slug: string
  description: string
  price: number
  duration: string
  level: string
  category: string
  cover_image_url: string
  whatsapp_link: string
  is_published: boolean
  is_featured: boolean
}

interface CourseModule {
  id: string
  course_id: string
  title: string
  description: string
  content: string
  video_url: string
  order_index: number
  duration_minutes: number
  is_free_preview: boolean
}

interface Quiz {
  id: string
  course_id: string
  module_id: string | null
  question: string
  options: { label: string; value: string }[]
  correct_answer: string
  explanation: string
  order_index: number
}

interface Ad {
  id: string
  title: string
  subtitle: string
  cta_text: string
  cta_link: string
  image_url: string
  badge_text: string
  variant: "card" | "banner" | "short" | "large" | "interstitial" | "floating"
  placement: string
  frequency: number
  interstitial_delay_seconds: number
  max_impressions_per_session: number
  starts_at: string | null
  ends_at: string | null
  is_active: boolean
  priority: number
  page_target: string
  created_at: string
}

interface Faculty {
  id: string
  name: string
  color_class: string
  border_class: string
  bg_class: string
}

interface Department {
  id: string
  faculty_id: string
  name: string
  jamb_cutoff: number
  post_utme: number
  duration: string
  careers: string
  description: string
}

interface AiPrompt {
  id: string
  name: string
  prompt: string
  description: string
}

interface AgreementCode {
  id: string
  code: string
  accommodation_name: string
  agreed_price: number
  negotiated_price?: number | null
  student_name: string
  student_contact: string
  is_verified: boolean
  created_at: string
}

interface ChatHistory {
  id: string
  session_id: string
  accommodation_id: string
  accommodation_name: string
  messages: unknown[]
  created_at: string
  updated_at: string
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-slate-400 text-xs mb-1">{label}</label>
      {children}
    </div>
  )
}

const inputCls =
  "w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-cyan-400/60"
const textareaCls =
  "w-full bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-cyan-400/60 resize-none"

export default function AdminPage() {
  const supabase = createClient()
  const router = useRouter()
  const [tab, setTab] = useState<Tab>("accommodations")
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("section")
    if (requested === "student_feedback" || requested === "learning_library" || requested === "media_storage") setTab(requested)
  }, [])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState("")
  const [emailingAccommodationId, setEmailingAccommodationId] = useState<string | null>(null)

  // Data
  const [accommodations, setAccommodations] = useState<Accommodation[]>([])
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [courseModules, setCourseModules] = useState<CourseModule[]>([])
  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [ads, setAds] = useState<Ad[]>([])
  const [faculties, setFaculties] = useState<Faculty[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [aiPrompts, setAiPrompts] = useState<AiPrompt[]>([])
  const [agreements, setAgreements] = useState<AgreementCode[]>([])
  const [chatHistories, setChatHistories] = useState<ChatHistory[]>([])
  const [expandedChat, setExpandedChat] = useState<string | null>(null)
  const [partnerApplications, setPartnerApplications] = useState<HostelApplication[]>([])
  const [selectedPartnerApp, setSelectedPartnerApp] = useState<HostelApplication | null>(null)
  const [partnerMessages, setPartnerMessages] = useState<PartnerMessage[]>([])
  const [partnerAdminMsg, setPartnerAdminMsg] = useState("")
  const [uploadingMedia, setUploadingMedia] = useState(false)
  const [partnerFilter, setPartnerFilter] = useState<"all" | "pending" | "approved" | "rejected">("all")
  const [academicYear, setAcademicYear] = useState("2026/2027")
  const [academicYearInput, setAcademicYearInput] = useState("2026/2027")
  const [listingsOpen, setListingsOpen] = useState(true)
  const defaultCommunityConfig: CommunityConfig = {
    whatsappUrl: "https://wa.me",
    topics: [
      { title: "Accommodation Tips", desc: "Real reviews of hostels near FUOYE, pricing info, and advice from students already on campus", posts: 48, whatsappUrl: "https://wa.me" },
      { title: "Admission & JAMB", desc: "Questions and answers about JAMB, post-UTME, clearance, and the admission process", posts: 73, whatsappUrl: "https://wa.me" },
      { title: "Academics & Courses", desc: "Study tips, course reviews, textbook recommendations, and department-specific advice", posts: 61, whatsappUrl: "https://wa.me" },
      { title: "Tech & Development", desc: "Web development, programming resources, tech clubs at FUOYE, and Tobix Tech opportunities", posts: 34, whatsappUrl: "https://wa.me" },
      { title: "Campus Life", desc: "Events, social activities, clubs, food spots, and everything about life at FUOYE", posts: 92, whatsappUrl: "https://wa.me" },
      { title: "Student Opportunities", desc: "Internships, scholarships, freelancing tips, and ways to earn while studying at FUOYE", posts: 27, whatsappUrl: "https://wa.me" },
    ],
  }
  const [communityConfig, setCommunityConfig] = useState<CommunityConfig>(defaultCommunityConfig)
  const [togglingListings, setTogglingListings] = useState(false)
  const [platformFee, setPlatformFee] = useState("")
  const [vatFee, setVatFee] = useState("")
  const [korapayFee, setKorapayFee] = useState("")
  const [feeSaving, setFeeSaving] = useState(false)
  const [bankAccounts, setBankAccounts] = useState<Array<{ id: string; label: string; bank_name: string; account_name: string; account_number: string; is_active: boolean }>>([])
  const [bankAccountForm, setBankAccountForm] = useState({ label: "", bankName: "", accountName: "", accountNumber: "" })
  const [bankSaving, setBankSaving] = useState(false)
  const [roommateSeekersMap, setRoommateSeekersMap] = useState<Record<string, RoommateSeeker[]>>({})
  const [roommateSeekersAll, setRoommateSeekersAll] = useState<RoommateSeeker[]>([])
  const [expandedRoommateAccom, setExpandedRoommateAccom] = useState<string | null>(null)
  const [rmSearch, setRmSearch] = useState("")
  const [rmStatusFilter, setRmStatusFilter] = useState<"all" | "seeking" | "matched" | "expired">("all")
  const [rmAccomFilter, setRmAccomFilter] = useState<string>("all")
  const [rmSelectedA, setRmSelectedA] = useState<RoommateSeeker | null>(null)
  const [rmSelectedB, setRmSelectedB] = useState<RoommateSeeker | null>(null)
  const [rmConfirmModal, setRmConfirmModal] = useState(false)
  const [rmRunningMatcher, setRmRunningMatcher] = useState(false)
  const [rmUnmatchTarget, setRmUnmatchTarget] = useState<RoommateSeeker | null>(null)
  const [rmUnmatchReason, setRmUnmatchReason] = useState("")

  async function runMatcherNow() {
    if (rmRunningMatcher) return
    setRmRunningMatcher(true)
    try {
      const res = await fetch("/api/cron/roommate-automatch", { method: "POST" })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data?.ok === false) {
        alert(`Auto-matcher failed: ${data?.error ?? res.statusText}`)
        return
      }
      const { matches = 0, scanned = 0 } = data
      alert(
        matches > 0
          ? `Auto-matcher paired ${matches} new roommate${matches === 1 ? "" : "s"} across ${scanned} seekers. Both users will see a consent prompt in their chat.`
          : `Auto-matcher scanned ${scanned} seeker${scanned === 1 ? "" : "s"} — no new compatible pairs right now.`,
      )
      await fetchAll()
    } catch (err) {
      alert(`Auto-matcher failed: ${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setRmRunningMatcher(false)
    }
  }
  const [bookingGroups, setBookingGroups] = useState<BookingGroupSummary[]>([])
  const [bookingSlots, setBookingSlots] = useState<Record<string, AgreementSlot[]>>({})
  const [bgSearch, setBgSearch] = useState("")
  const [bgStatusFilter, setBgStatusFilter] = useState<"all" | "forming" | "complete" | "paid" | "cancelled" | "expired">("all")
  const [expandedBookingGroup, setExpandedBookingGroup] = useState<string | null>(null)
  const [editingAppRules, setEditingAppRules] = useState<string>("")
  const [adminNotesInput, setAdminNotesInput] = useState<string>("")
  const [mediaImgUrls, setMediaImgUrls] = useState<string>("")
  const [mediaVideoUrl, setMediaVideoUrl] = useState<string>("")
  const [mediaExtraFiles, setMediaExtraFiles] = useState<string>("")
  const [mediaUploadTab, setMediaUploadTab] = useState<"link" | "upload">("upload")
  const adminImgInputRef = useRef<HTMLInputElement>(null)
  const adminVideoInputRef = useRef<HTMLInputElement>(null)
  const adminFileInputRef = useRef<HTMLInputElement>(null)

  // Courses sub-tab
  const [courseSubTab, setCourseSubTab] = useState<"list" | "modules" | "quizzes">("list")
  const [selectedCourseId, setSelectedCourseId] = useState<string>("")

  // Editing states
  const [editingAccom, setEditingAccom] = useState<Partial<Accommodation> | null>(null)
  const [editingBlog, setEditingBlog] = useState<Partial<BlogPost> | null>(null)
  const [editingCourse, setEditingCourse] = useState<Partial<Course> | null>(null)
  const [editingModule, setEditingModule] = useState<Partial<CourseModule> | null>(null)
  const [editingQuiz, setEditingQuiz] = useState<Partial<Quiz> | null>(null)
  const [editingAd, setEditingAd] = useState<Partial<Ad> | null>(null)
  const [uploadingAdImage, setUploadingAdImage] = useState(false)
  const [editingFaculty, setEditingFaculty] = useState<Partial<Faculty> | null>(null)
  const [editingDept, setEditingDept] = useState<Partial<Department> | null>(null)
  const [editingPrompt, setEditingPrompt] = useState<Partial<AiPrompt> | null>(null)

  useEffect(() => {
  fetchAll()
  loadBankAccounts()
  }, [])

  async function fetchAll() {
    setLoading(true)
    try {
      const results = await Promise.allSettled([
        supabase.from("accommodations").select("*").order("created_at", { ascending: false }),
        supabase.from("blog_posts").select("*").order("created_at", { ascending: false }),
        supabase.from("courses").select("*").order("created_at", { ascending: false }),
        supabase.from("course_modules").select("*").order("order_index"),
        supabase.from("quizzes").select("*").order("order_index"),
        fetch("/api/ads/admin", { cache: "no-store" }).then(async response => { const payload = await response.json(); if (!response.ok) throw new Error(payload.error || "Unable to load ads"); return { data: payload.ads as Ad[] } }),
        supabase.from("faculties").select("*").order("name"),
        supabase.from("departments").select("*").order("name"),
        supabase.from("ai_prompts").select("*"),
        supabase.from("agreement_codes").select("*").order("created_at", { ascending: false }),
        supabase.from("chat_histories").select("*").order("updated_at", { ascending: false }),
        supabase.from("hostel_applications").select("*").order("created_at", { ascending: false }),
        supabase.from("site_settings").select("key, value"),
        supabase.from("roommate_seekers").select("*").order("created_at", { ascending: false }),
        fetch("/api/admin/booking-groups", { cache: "no-store" }).then(async (response) => {
          const payload = await response.json()
          if (!response.ok || !payload.ok) throw new Error(payload.error ?? "Booking groups unavailable")
          return { data: payload.groups ?? [], slots: payload.slots ?? [] }
        }),
        supabase.from("payment_fee_settings").select("platform_fee_amount, vat_rate_basis_points, processing_fee_amount, currency").eq("is_active", true).maybeSingle(),
      ])

      const val = <T,>(r: PromiseSettledResult<T>, fallback: unknown): T =>
        r.status === "fulfilled" ? r.value : fallback as T

      const accoms    = val(results[0], { data: [] }) as { data: Accommodation[] | null }
      const posts     = val(results[1], { data: [] }) as { data: BlogPost[] | null }
      const courseData= val(results[2], { data: [] }) as { data: Course[] | null }
      const mods      = val(results[3], { data: [] }) as { data: CourseModule[] | null }
      const qzs       = val(results[4], { data: [] }) as { data: Quiz[] | null }
      const adsData   = val(results[5], { data: [] }) as { data: Ad[] | null }
      const facs      = val(results[6], { data: [] }) as { data: Faculty[] | null }
      const depts     = val(results[7], { data: [] }) as { data: Department[] | null }
      const prompts   = val(results[8], { data: [] }) as { data: AiPrompt[] | null }
      const codes     = val(results[9], { data: [] }) as { data: AgreementCode[] | null }
      const chats     = val(results[10], { data: [] }) as { data: ChatHistory[] | null }
      const partnerApps = val(results[11], { data: [] }) as { data: HostelApplication[] | null }
      const siteSettings = val(results[12], { data: [] }) as { data: { key: string; value: string }[] | null }
      const roommateRows = val(results[13], { data: [] }) as { data: RoommateSeeker[] | null }
      const bookingGroupsResponse = val(results[14], { data: [], slots: [] }) as { data: BookingGroupSummary[]; slots: AgreementSlot[] }
      const bookingGroupsRows = { data: bookingGroupsResponse.data }
      const bookingSlotsRows = { data: bookingGroupsResponse.slots }
      const feeSettings = val(results[15], { data: null } as never) as { data: { platform_fee_amount: number; vat_rate_basis_points: number; processing_fee_amount: number } | null }

      const communitySetting = (siteSettings.data || []).find((setting) => setting.key === "community_config")
      if (communitySetting?.value) {
        try {
          const saved = JSON.parse(communitySetting.value) as Partial<CommunityConfig>
          setCommunityConfig({
            whatsappUrl: saved.whatsappUrl || defaultCommunityConfig.whatsappUrl,
            topics: saved.topics?.length ? saved.topics.map((topic, index) => ({ ...defaultCommunityConfig.topics[index % defaultCommunityConfig.topics.length], ...topic })) : defaultCommunityConfig.topics,
          })
        } catch { setCommunityConfig(defaultCommunityConfig) }
      }
      setAccommodations(accoms.data || [])
      setBlogPosts(posts.data || [])
      setCourses(courseData.data || [])
      setCourseModules(mods.data || [])
      setQuizzes(qzs.data || [])
      setAds(adsData.data || [])
      setFaculties(facs.data || [])
      setDepartments(depts.data || [])
      setAiPrompts(prompts.data || [])
      setAgreements(codes.data || [])
      setChatHistories(chats.data || [])
      setPartnerApplications(partnerApps.data || [])
      const settingsMap = Object.fromEntries((siteSettings.data || []).map((r) => [r.key, r.value]))
      const yr = settingsMap["academic_year"] ?? "2026/2027"
      setAcademicYear(yr)
      setAcademicYearInput(yr)
  setListingsOpen(settingsMap["listings_open"] !== "false")
  setPlatformFee(feeSettings.data ? String(feeSettings.data.platform_fee_amount) : "")
  setVatFee(feeSettings.data ? String(feeSettings.data.vat_rate_basis_points / 100) : "")
  setKorapayFee(feeSettings.data ? String(feeSettings.data.processing_fee_amount) : "")
  // Flat list for the dedicated Roommate Matching tab
      setRoommateSeekersAll(roommateRows.data || [])
      // Group by accommodation_id for the inline accommodation view
      const rmMap: Record<string, RoommateSeeker[]> = {}
      for (const seeker of (roommateRows.data || [])) {
        if (!rmMap[seeker.accommodation_id]) rmMap[seeker.accommodation_id] = []
        rmMap[seeker.accommodation_id].push(seeker)
      }
      setRoommateSeekersMap(rmMap)

      // Booking groups
      setBookingGroups(bookingGroupsRows.data || [])
      const slotsMap: Record<string, AgreementSlot[]> = {}
      for (const slot of (bookingSlotsRows.data || [])) {
        if (!slot.group_id) continue
        if (!slotsMap[slot.group_id]) slotsMap[slot.group_id] = []
        slotsMap[slot.group_id].push(slot)
      }
      setBookingSlots(slotsMap)
    } catch (err) {
      console.error("[admin] fetchAll error:", err)
    } finally {
      setLoading(false)
    }
  }

  async function signOut() {
    await supabase.auth.signOut()
    router.push("/auth/login")
    router.refresh()
  }

  function flash(m: string) {
    setMsg(m)
    setTimeout(() => setMsg(""), 3000)
  }

  async function adminMatchRoommates(seekerA: RoommateSeeker, seekerB: RoommateSeeker) {
    setSaving(true)
    try {
      // Call the server-side route — it updates DB rows AND injects match
      // notification messages into both users' chat histories so the AI
      // is immediately aware of the match and can inform them in real-time.
      const res = await fetch("/api/accommodation/admin-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seekerAId: seekerA.id, seekerBId: seekerB.id }),
      })
      const json = await res.json()
      if (!res.ok) {
        flash(`Match failed: ${json.error ?? "Unknown error"}`)
        setSaving(false)
        return
      }
      await fetchAll()
      flash(`Matched ${seekerA.full_name} with ${seekerB.full_name} — proposal sent to both chats!`)
    } catch (err) {
      console.error("[admin] adminMatchRoommates error:", err)
      flash("Match failed — see console for details.")
    }
    setSaving(false)
  }

  async function confirmRoommateMatch(seeker: RoommateSeeker, field: "match_confirmed_by_user" | "match_confirmed_by_partner") {
    await supabase.from("roommate_seekers").update({ [field]: true, updated_at: new Date().toISOString() }).eq("id", seeker.id)
    await fetchAll()
    flash("Confirmation recorded.")
  }

  async function unmatchRoommates(seeker: RoommateSeeker, reason?: string) {
    setSaving(true)
    try {
      const res = await fetch("/api/accommodation/admin-unmatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seekerId: seeker.id, reason: reason?.trim() ?? "" }),
      })
      const json = await res.json()
      if (!res.ok) {
        flash(`Unmatch failed: ${json.error ?? "Unknown error"}`)
      } else {
        const who = Array.isArray(json.unmatched) ? json.unmatched.filter(Boolean).join(" & ") : seeker.full_name
        const note = json.groupAction === "dissolved"
          ? " Shared booking group was dissolved."
          : json.groupAction === "kept_due_to_payment"
          ? " Booking group was kept (a slot is already paid)."
          : ""
        flash(`Unmatched ${who}. Both notified in their chats.${note}`)
      }
      await fetchAll()
    } catch (err) {
      console.error("[admin] unmatchRoommates error:", err)
      flash("Unmatch failed — see console for details.")
    }
    setSaving(false)
  }

  async function adjustRooms(accommodationId: string, delta: number) {
    setSaving(true)
    try {
      const res = await fetch("/api/admin/adjust-rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accommodationId, delta }),
      })
      const json = await res.json()
      if (!res.ok) {
        flash(`Rooms update failed: ${json.error ?? "Unknown error"}`)
      } else {
        flash(`Rooms available set to ${json.rooms_available}.`)
      }
      await fetchAll()
    } catch (err) {
      console.error("[admin] adjustRooms error:", err)
      flash("Rooms update failed.")
    }
    setSaving(false)
  }

  async function markCodePaid(codeId: string, codeLabel: string) {
    if (!confirm(`Mark code ${codeLabel} as PAID? This cannot be automatically undone — use it only when the roommate actually paid (cash, transfer, etc.).`)) return
    setSaving(true)
    try {
      const res = await fetch("/api/admin/mark-code-paid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codeId }),
      })
      const json = await res.json()
      if (!res.ok) {
        flash(`Mark paid failed: ${json.error ?? "Unknown error"}`)
      } else if (json.alreadyPaid) {
        flash(`${codeLabel} was already paid.`)
      } else {
        const suffix = json.groupFullyPaid
          ? ` Group fully paid — ${typeof json.newRoomsAvailable === "number" ? `rooms left: ${json.newRoomsAvailable}` : "rooms updated"}.`
          : " Partial: group not fully paid yet."
        flash(`${codeLabel} marked paid.${suffix}`)
      }
      await fetchAll()
    } catch (err) {
      console.error("[admin] markCodePaid error:", err)
      flash("Mark paid failed.")
    }
    setSaving(false)
  }

  function openUnmatchModal(seeker: RoommateSeeker) {
    setRmUnmatchTarget(seeker)
    setRmUnmatchReason("")
  }
  function closeUnmatchModal() {
    setRmUnmatchTarget(null)
    setRmUnmatchReason("")
  }
  async function confirmUnmatch() {
    if (!rmUnmatchTarget) return
    const target = rmUnmatchTarget
    const reason = rmUnmatchReason
    closeUnmatchModal()
    await unmatchRoommates(target, reason)
  }

  async function expireRoommateSeeker(id: string) {
    await supabase.from("roommate_seekers").update({ status: "expired", updated_at: new Date().toISOString() }).eq("id", id)
    await fetchAll()
    flash("Seeker marked as expired.")
  }

  async function deleteRoommateSeeker(id: string) {
    if (!confirm("Permanently delete this roommate seeker record?")) return
    await supabase.from("roommate_seekers").delete().eq("id", id)
    await fetchAll()
    flash("Seeker deleted.")
  }

  async function manualMatchRoommates(a: RoommateSeeker, b: RoommateSeeker) {
    setRmSelectedA(null)
    setRmSelectedB(null)
    setRmConfirmModal(false)
    await adminMatchRoommates(a, b)
  }

  async function saveAcademicYear() {
    if (!academicYearInput.trim()) return
    setSaving(true)
    await supabase
      .from("site_settings")
      .upsert({ key: "academic_year", value: academicYearInput.trim(), updated_at: new Date().toISOString() })
    setAcademicYear(academicYearInput.trim())
    flash(`Academic year updated to ${academicYearInput.trim()}`)
    setSaving(false)
  }

  async function loadBankAccounts() {
    const response = await fetch("/api/admin/payments")
    if (response.ok) setBankAccounts((await response.json()).accounts || [])
  }

  async function saveBankAccount() {
    setBankSaving(true)
    const response = await fetch("/api/admin/payments", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "account", ...bankAccountForm }) })
    const data = await response.json().catch(() => ({}))
    flash(response.ok ? "Bank account saved." : data.error || "Could not save bank account.")
    if (response.ok) { setBankAccountForm({ label: "", bankName: "", accountName: "", accountNumber: "" }); await loadBankAccounts() }
    setBankSaving(false)
  }

  async function saveFeeSettings() {
  setFeeSaving(true)
  const platform = Math.max(0, Math.floor(Number(platformFee || 0)))
  const vatRate = Math.max(0, Math.min(100, Number(vatFee || 0)))
  const processing = Math.max(0, Math.floor(Number(korapayFee || 0)))
  const { error } = await supabase.from("payment_fee_settings").update({
  platform_fee_amount: platform,
  vat_rate_basis_points: Math.round(vatRate * 100),
  processing_fee_amount: processing,
  currency: "NGN",
  updated_at: new Date().toISOString(),
  }).eq("is_active", true)
  flash(error ? "Could not save fee settings." : "Payment fees updated.")
  setFeeSaving(false)
  }

  async function toggleListings(open: boolean) {
    setTogglingListings(true)
    const { error } = await supabase
      .from("site_settings")
      .upsert(
        { key: "listings_open", value: open ? "true" : "false", updated_at: new Date().toISOString() },
        { onConflict: "key" }
      )
    if (!error) {
      setListingsOpen(open)
      flash(open ? "New listings are now OPEN." : "New listings are now CLOSED.")
    } else {
      flash("Failed to save — check Supabase RLS policies.")
    }
    setTogglingListings(false)
  }

  // --- PARTNER APPLICATIONS ---
  async function loadPartnerMessages(appId: string) {
    const { data } = await supabase
      .from("partner_messages")
      .select("*")
      .eq("application_id", appId)
      .order("created_at", { ascending: true })
    setPartnerMessages(data ?? [])
  }

  async function selectPartnerApp(app: HostelApplication) {
    setSelectedPartnerApp(app)
    setEditingAppRules(app.ai_rules ?? "")
    setAdminNotesInput(app.admin_notes ?? "")
    setMediaImgUrls((app.image_urls ?? []).join(", "))
    setMediaVideoUrl(app.video_url ?? "")
    setMediaExtraFiles((app.additional_files ?? []).join(", "))
    setMediaUploadTab("upload")
    await loadPartnerMessages(app.id)
  }

  async function updatePartnerStatus(app: HostelApplication, status: "approved" | "rejected", notes: string) {
    setSaving(true)
    const updates: Partial<HostelApplication> = { status, admin_notes: notes || null }

    if (status === "approved") {
      // Create accommodation entry from application
      const { data: newAccom } = await supabase.from("accommodations").insert({
        name: app.hostel_name,
        location: app.location,
        type: app.type,
        min_price: app.min_price,
        max_price: app.max_price,
        rooms_available: app.rooms_available,
        landlord_whatsapp: app.landlord_whatsapp,
        description: app.description,
        amenities: app.amenities,
        image_url: app.image_urls?.[0] ?? null,
        image_urls: app.image_urls ?? [],
        video_url: app.video_url,
        ai_rules: app.ai_rules,
        is_available: true,
      }).select("id").single()

      if (newAccom?.id) updates.accommodation_id = newAccom.id
    }

    await supabase.from("hostel_applications").update(updates).eq("id", app.id)
    await fetchAll()
    setSelectedPartnerApp((p) => p ? { ...p, ...updates } : null)
    flash(status === "approved" ? "Application approved and hostel listed!" : "Application rejected.")
    setSaving(false)
  }

  async function savePartnerAiRules(appId: string) {
    setSaving(true)
    await supabase.from("hostel_applications").update({ ai_rules: editingAppRules }).eq("id", appId)
    // also update linked accommodation if it exists
    const app = partnerApplications.find((a) => a.id === appId)
    if (app?.accommodation_id) {
      await supabase.from("accommodations").update({ ai_rules: editingAppRules }).eq("id", app.accommodation_id)
    }
    await fetchAll()
    flash("AI rules saved.")
    setSaving(false)
  }

  async function updatePartnerMedia(appId: string, fields: { image_urls?: string[]; video_url?: string; additional_files?: string[] }) {
    setSaving(true)
    await supabase.from("hostel_applications").update(fields).eq("id", appId)
    const app = partnerApplications.find((a) => a.id === appId)
    if (app?.accommodation_id) {
      const accomUpdate: Record<string, unknown> = {}
      if (fields.image_urls) {
        accomUpdate.image_url = fields.image_urls[0] ?? null
        accomUpdate.image_urls = fields.image_urls
      }
      if (fields.video_url !== undefined) accomUpdate.video_url = fields.video_url
      if (Object.keys(accomUpdate).length > 0) {
        await supabase.from("accommodations").update(accomUpdate).eq("id", app.accommodation_id)
      }
    }
    await fetchAll()
    setSelectedPartnerApp((p) => p ? { ...p, ...fields } : null)
    flash("Media updated!")
    setSaving(false)
  }

  async function adminUploadFiles(files: FileList | null, type: "images" | "video" | "files") {
    if (!files || files.length === 0) return
    setUploadingMedia(true)
    try {
      const purpose = type === "files" ? "study" : "hostel"
      const uploads = await uploadMediaFiles(Array.from(files),purpose)
      const urls: string[] = uploads.map(item => item.url)
      if (type === "images") {
        setMediaImgUrls((prev) => {
          const existing = prev.split(",").map((s) => s.trim()).filter(Boolean)
          return [...existing, ...urls].join(", ")
        })
      } else if (type === "video") {
        setMediaVideoUrl(urls[0] ?? "")
      } else {
        setMediaExtraFiles((prev) => {
          const existing = prev.split(",").map((s) => s.trim()).filter(Boolean)
          return [...existing, ...urls].join(", ")
        })
      }
      flash(`${urls.length} file(s) uploaded!`)
    } catch (error) {
      flash(error instanceof Error ? error.message : "Media upload failed")
    } finally {
      setUploadingMedia(false)
    }
  }

  async function sendPartnerAdminMessage(appId: string) {
    if (!partnerAdminMsg.trim()) return
    await supabase.from("partner_messages").insert({
      application_id: appId,
      sender: "admin",
      message: partnerAdminMsg.trim(),
    })
    setPartnerAdminMsg("")
    await loadPartnerMessages(appId)
    flash("Message sent.")
  }

  // --- ACCOMMODATIONS ---
  async function saveAccom() {
    if (!editingAccom) return
    setSaving(true)
    const amenities =
      typeof editingAccom.amenities === "string"
        ? (editingAccom.amenities as unknown as string).split(",").map((s) => s.trim()).filter(Boolean)
        : editingAccom.amenities
    const payload = { ...editingAccom, amenities }
    if (editingAccom.id) {
      await supabase.from("accommodations").update(payload).eq("id", editingAccom.id)
    } else {
      await supabase.from("accommodations").insert(payload)
    }
    setEditingAccom(null)
    await fetchAll()
    flash("Accommodation saved!")
    setSaving(false)
  }

  async function deleteAccom(id: string) {
  if (!confirm("Delete this accommodation?")) return
  await supabase.from("accommodations").delete().eq("id", id)
  await fetchAll()
  flash("Deleted.")
  }

  async function emailAccommodation(a: Accommodation) {
  if (!a.is_available || emailingAccommodationId) return
  if (!confirm(`Send a new accommodation announcement for ${a.name} to all users with emails?`)) return
  setEmailingAccommodationId(a.id)
  try {
    const res = await fetch("/api/admin/accommodation/email-notification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accommodationId: a.id }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || "Failed to send announcement")
    flash(`Accommodation email sent to ${data.sent} users${data.failed ? ` (${data.failed} failed)` : ""}.`)
  } catch (error) {
    flash(error instanceof Error ? error.message : "Failed to send announcement")
  } finally {
    setEmailingAccommodationId(null)
  }
  }


  // --- BLOG ---
  async function saveBlog() {
    if (!editingBlog) return
    setSaving(true)
    const tags =
      typeof editingBlog.tags === "string"
        ? (editingBlog.tags as unknown as string).split(",").map((s) => s.trim()).filter(Boolean)
        : editingBlog.tags
    const slug =
      editingBlog.slug ||
      editingBlog.title?.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "") ||
      ""
    const payload = { ...editingBlog, tags, slug, updated_at: new Date().toISOString() }
    if (editingBlog.id) {
      await supabase.from("blog_posts").update(payload).eq("id", editingBlog.id)
    } else {
      await supabase.from("blog_posts").insert(payload)
    }
    setEditingBlog(null)
    await fetchAll()
    flash("Blog post saved!")
    setSaving(false)
  }

  async function deleteBlog(id: string) {
    if (!confirm("Delete this blog post?")) return
    await supabase.from("blog_posts").delete().eq("id", id)
    await fetchAll()
    flash("Deleted.")
  }

  async function togglePublishBlog(post: BlogPost) {
    await supabase.from("blog_posts").update({ published: !post.published }).eq("id", post.id)
    await fetchAll()
    flash(post.published ? "Post unpublished." : "Post published!")
  }

  // --- COURSES ---
  async function saveCourse() {
    if (!editingCourse) return
    setSaving(true)
    const slug =
      editingCourse.slug ||
      editingCourse.title?.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "") ||
      ""
    const payload = { ...editingCourse, slug, updated_at: new Date().toISOString() }
    if (editingCourse.id) {
      await supabase.from("courses").update(payload).eq("id", editingCourse.id)
    } else {
      await supabase.from("courses").insert(payload)
    }
    setEditingCourse(null)
    await fetchAll()
    flash("Course saved!")
    setSaving(false)
  }

  async function deleteCourse(id: string) {
    if (!confirm("Delete this course and all its modules/quizzes?")) return
    await supabase.from("courses").delete().eq("id", id)
    await fetchAll()
    flash("Deleted.")
  }

  // --- COURSE MODULES ---
  async function saveModule() {
    if (!editingModule) return
    setSaving(true)
    const payload = { ...editingModule, updated_at: new Date().toISOString() }
    if (editingModule.id) {
      await supabase.from("course_modules").update(payload).eq("id", editingModule.id)
    } else {
      await supabase.from("course_modules").insert(payload)
    }
    setEditingModule(null)
    await fetchAll()
    flash("Module saved!")
    setSaving(false)
  }

  async function deleteModule(id: string) {
    if (!confirm("Delete this module?")) return
    await supabase.from("course_modules").delete().eq("id", id)
    await fetchAll()
    flash("Module deleted.")
  }

  // --- QUIZZES ---
  async function saveQuiz() {
    if (!editingQuiz) return
    setSaving(true)
    // Parse options from string if needed
    let options = editingQuiz.options
    if (typeof options === "string") {
      try {
        options = JSON.parse(options as unknown as string)
      } catch {
        options = []
      }
    }
    const payload = { ...editingQuiz, options, updated_at: new Date().toISOString() }
    if (editingQuiz.id) {
      await supabase.from("quizzes").update(payload).eq("id", editingQuiz.id)
    } else {
      await supabase.from("quizzes").insert(payload)
    }
    setEditingQuiz(null)
    await fetchAll()
    flash("Quiz question saved!")
    setSaving(false)
  }

  async function deleteQuiz(id: string) {
    if (!confirm("Delete this quiz question?")) return
    await supabase.from("quizzes").delete().eq("id", id)
    await fetchAll()
    flash("Quiz deleted.")
  }

  // --- ADS (all mutations go through /api/ads which uses service-role key) ---
  async function uploadAdImage(file: File) {
    if (!editingAd || uploadingAdImage) return
    setUploadingAdImage(true)
    try {
      const uploaded = await uploadToMediaStorage(file,"advert")
      setEditingAd(current => current ? {...current,image_url: uploaded.url} : current)
      flash("Ad image uploaded.")
    } catch {
      flash("Ad image upload failed. Please try again.")
    } finally {
      setUploadingAdImage(false)
    }
  }

  async function saveAd() {
    if (!editingAd) return
    setSaving(true)
    const isNew = !editingAd.id
    const method = isNew ? "POST" : "PATCH"
    const res = await fetch("/api/ads", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingAd),
    })
    const json = await res.json()
    if (!res.ok) { flash("Error saving ad: " + (json.error ?? res.statusText)); setSaving(false); return }
    setEditingAd(null)
    await fetchAll()
    flash(isNew ? "Ad created!" : "Ad saved!")
    setSaving(false)
  }

  async function deleteAd(id: string) {
    if (!confirm("Delete this ad?")) return
    const res = await fetch(`/api/ads?id=${id}`, { method: "DELETE" })
    const json = await res.json()
    if (!res.ok) { flash("Error deleting ad: " + (json.error ?? res.statusText)); return }
    await fetchAll()
    flash("Ad deleted.")
  }

  async function toggleAd(ad: Ad) {
    const newState = !ad.is_active
    const res = await fetch("/api/ads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: ad.id, is_active: newState }),
    })
    const json = await res.json()
    if (!res.ok) { flash("Error toggling ad: " + (json.error ?? res.statusText)); return }
    await fetchAll()
    flash(newState ? "Ad activated!" : "Ad paused.")
  }

  // --- FACULTIES ---
  async function saveFaculty() {
    if (!editingFaculty) return
    setSaving(true)
    if (editingFaculty.id) {
      await supabase.from("faculties").update(editingFaculty).eq("id", editingFaculty.id)
    } else {
      await supabase.from("faculties").insert(editingFaculty)
    }
    setEditingFaculty(null)
    await fetchAll()
    flash("Faculty saved!")
    setSaving(false)
  }

  async function deleteFaculty(id: string) {
    if (!confirm("Delete this faculty?")) return
    await supabase.from("faculties").delete().eq("id", id)
    await fetchAll()
    flash("Deleted.")
  }

  // --- DEPARTMENTS ---
  async function saveDept() {
    if (!editingDept) return
    setSaving(true)
    if (editingDept.id) {
      await supabase.from("departments").update(editingDept).eq("id", editingDept.id)
    } else {
      await supabase.from("departments").insert(editingDept)
    }
    setEditingDept(null)
    await fetchAll()
    flash("Department saved!")
    setSaving(false)
  }

  async function deleteDept(id: string) {
    if (!confirm("Delete this department?")) return
    await supabase.from("departments").delete().eq("id", id)
    await fetchAll()
    flash("Deleted.")
  }

  // --- AI PROMPTS ---
  async function savePrompt() {
    if (!editingPrompt) return
    setSaving(true)
    await supabase
      .from("ai_prompts")
      .update({ prompt: editingPrompt.prompt, updated_at: new Date().toISOString() })
      .eq("id", editingPrompt.id)
    setEditingPrompt(null)
    await fetchAll()
    flash("AI prompt updated!")
    setSaving(false)
  }

  // --- AGREEMENTS ---
  async function verifyAgreement(id: string) {
    await supabase.from("agreement_codes").update({ is_verified: true }).eq("id", id)
    await fetchAll()
    flash("Agreement verified!")
  }

  // Filtered helpers
  const modulesForCourse = courseModules.filter((m) => m.course_id === selectedCourseId)
  const quizzesForCourse = quizzes.filter((q) => q.course_id === selectedCourseId)
  const selectedCourseName = courses.find((c) => c.id === selectedCourseId)?.title || ""

  const tabs: { id: Tab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: "accommodations", label: "Accommodations", icon: <Building2 size={14} />, count: accommodations.length },
    { id: "student_feedback", label: "Feedback Inbox", icon: <MessageCircle size={14} /> },
    { id: "blog", label: "Blog", icon: <Newspaper size={14} />, count: blogPosts.length },
    { id: "courses", label: "Courses", icon: <MonitorPlay size={14} />, count: courses.length },
    { id: "ads", label: "Ads", icon: <Megaphone size={14} />, count: ads.filter((a) => a.is_active).length },
  { id: "email_campaigns", label: "Email campaigns", icon: <Mail size={14} /> },
    { id: "faculties", label: "Faculties", icon: <Home size={14} />, count: faculties.length },
    { id: "departments", label: "Departments", icon: <GraduationCap size={14} />, count: departments.length },
    { id: "ai_prompts", label: "AI Prompts", icon: <Bot size={14} />, count: aiPrompts.length },
    {
      id: "agreements",
      label: "Agreements",
      icon: <ShieldCheck size={14} />,
      count: agreements.filter((a) => !a.is_verified).length,
    },
    { id: "chat_history", label: "Chat History", icon: <History size={14} />, count: chatHistories.length },
    {
      id: "partner_applications",
      label: "Partner Applications",
      icon: <Building2 size={14} />,
      count: partnerApplications.filter((a) => a.status === "pending").length,
    },
    { id: "settings", label: "Site Settings", icon: <Settings size={14} /> },
  { id: "community", label: "Community Page", icon: <MessageCircle size={14} /> },
  { id: "payment_receipts", label: "Payment Receipts", icon: <CreditCard size={14} /> },
  { id: "learning_library", label: "Learning Library", icon: <BookOpen size={14} /> },

  { id: "media_storage", label: "Storage Health", icon: <HardDrive size={14} /> },
    {
      id: "roommate_matching",
      label: "Roommate Matching",
      icon: <Heart size={14} />,
      count: roommateSeekersAll.filter((s) => s.status === "seeking").length,
    },
    {
      id: "booking_groups",
      label: "Booking Groups",
      icon: <Users2 size={14} />,
      count: bookingGroups.filter((g) => g.status === "forming" || g.status === "complete").length,
    },
    {
      id: "escrow",
      label: "Escrow & Staff",
      icon: <HandCoins size={14} />,
    },
    {
      id: "accommodation_requests",
      label: "Room Requests",
      icon: <MapPin size={14} />,
    },
    {
      id: "merges",
      label: "Merges",
      icon: <Users2 size={14} />,
    },
    {
      id: "talk",
      label: "Talk to Tobix",
      icon: <MessageCircle size={14} />,
    },
    {
      id: "cutoff_marks",
      label: "Cutoff Marks",
      icon: <GraduationCap size={14} />,
    },
    {
      id: "security",
      label: "Security",
      icon: <ShieldCheck size={14} />,
    },
  ]

  const SaveCancel = ({ onSave, onCancel }: { onSave: () => void; onCancel: () => void }) => (
    <div className="flex gap-3 pt-2">
      <button
        onClick={onSave}
        disabled={saving}
        className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-5 py-2 rounded-xl transition-colors"
      >
        <Check size={14} /> {saving ? "Saving..." : "Save"}
      </button>
      <button
        onClick={onCancel}
        className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white text-sm px-5 py-2 rounded-xl transition-colors"
      >
        <X size={14} /> Cancel
      </button>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#080d17] text-white">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/60 sticky top-0 z-50 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl min-w-0 flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-4 sm:py-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Image
              src="https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/1002834394-dmIxWDzCRXfYkPAI0aJxHDDrEtbN24.jpg"
              alt="Tobix Tech"
              width={32}
              height={32}
              className="rounded-lg object-cover"
            />
            <div>
              <p className="font-bold text-sm text-white">Tobix Tech Admin</p>
              <p className="text-slate-500 text-xs">Dashboard — Ikeh Dominion</p>
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-2 sm:gap-4">
            <a href="/admin?section=student_feedback" className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-cyan-400/25 bg-cyan-400/10 px-2.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-400/20 sm:px-3">
              <MessageCircle size={15}/><span className="hidden sm:inline">Feedback Inbox</span><span className="sm:hidden">Feedback</span>
            </a>
            <a
              href="/admin/profiles"
              className="flex items-center gap-2 text-slate-400 hover:text-cyan-400 text-sm transition-colors"
            >
              <Users size={15} /> User Profiles
            </a>
            <button
              onClick={signOut}
              className="flex items-center gap-2 text-slate-400 hover:text-rose-400 text-sm transition-colors"
            >
              <LogOut size={15} /> Sign Out
            </button>
          </div>
        </div>
      </header>

      {msg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-cyan-500 text-slate-900 font-semibold text-sm px-5 py-2.5 rounded-full shadow-lg animate-in fade-in">
          {msg}
        </div>
      )}

  <div className="mx-auto flex max-w-[1500px] min-w-0 gap-4 px-3 py-4 sm:px-4 sm:py-6 lg:gap-6 lg:px-6">
  <aside className="hidden h-[calc(100vh-10rem)] w-64 shrink-0 flex-col rounded-2xl border border-slate-800 bg-slate-900/70 p-3 lg:flex">
    <div className="border-b border-slate-800 px-3 pb-4"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-400">Control centre</p><p className="mt-1 text-sm text-slate-400">Manage TobixFuoye</p></div>
    <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto pt-3" aria-label="Admin sections">
      {tabs.map((t) => <button key={t.id} onClick={() => setTab(t.id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${tab === t.id ? "bg-cyan-500 font-semibold text-slate-950" : "text-slate-400 hover:bg-slate-800 hover:text-white"}`}>{t.icon}<span className="min-w-0 flex-1 truncate">{t.label}</span>{t.count !== undefined && <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${tab === t.id ? "bg-slate-950/20" : "bg-slate-800"}`}>{t.count}</span>}</button>)}
    </nav>
  </aside>
  <main className="min-w-0 flex-1">
  <div className="mb-5 lg:hidden"><label htmlFor="admin-section" className="sr-only">Admin section</label><select id="admin-section" value={tab} onChange={(event) => setTab(event.target.value as Tab)} className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-3 text-sm text-white">{tabs.map((t) => <option key={t.id} value={t.id}>{t.label}{t.count !== undefined ? ` (${t.count})` : ""}</option>)}</select></div>

  {loading ? (
          <div className="flex items-center gap-3 text-slate-400 text-sm py-20 justify-center">
            <div className="w-5 h-5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
            Loading...
          </div>
        ) : (
          <>
            {/* ===== ACCOMMODATIONS ===== */}
            {tab === "accommodations" && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold">Accommodations</h2>
                    <p className="text-slate-500 text-xs mt-0.5">
                      Each listing has its own AI rules that TobixAI uses when students negotiate.
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      setEditingAccom({
                        is_available: true,
                        amenities: [],
                        rooms_available: 1,
                        max_roommates: 1,
                        occupancy_mode: "both",
                        min_price: 10000,
                        max_price: 30000,
                        ai_rules: "",
                      })
                    }
                    className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-4 py-2 rounded-xl transition-colors"
                  >
                    <Plus size={15} /> Add Listing
                  </button>
                </div>

                {editingAccom && (
                  <div className="bg-slate-900/80 border border-cyan-400/20 rounded-2xl p-6 space-y-5">
                    <h3 className="font-semibold text-cyan-400 text-base">
                      {editingAccom.id ? "Edit" : "New"} Accommodation
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Name">
                        <input
                          type="text"
                          value={editingAccom.name ?? ""}
                          onChange={(e) => setEditingAccom({ ...editingAccom, name: e.target.value })}
                          className={inputCls}
                          placeholder="e.g. Peace Hostel"
                        />
                      </Field>
                      <Field label="Location">
                        <input
                          type="text"
                          value={editingAccom.location ?? ""}
                          onChange={(e) => setEditingAccom({ ...editingAccom, location: e.target.value })}
                          className={inputCls}
                          placeholder="e.g. Off-campus, Oye-Ekiti"
                        />
                      </Field>
                      <Field label="Campus">
                        <select
                          value={editingAccom.campus ?? "oye"}
                          onChange={(e) => {
                            const campus = e.target.value as CampusId
                            // Reset area to the first valid area for the new campus
                            const firstArea = getCampus(campus)?.areas[0] ?? ""
                            setEditingAccom({ ...editingAccom, campus, area: firstArea })
                          }}
                          className={inputCls}
                        >
                          {CAMPUSES.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Area / Town">
                        <select
                          value={editingAccom.area ?? ""}
                          onChange={(e) => setEditingAccom({ ...editingAccom, area: e.target.value })}
                          className={inputCls}
                        >
                          <option value="">Select an area…</option>
                          {(getCampus(editingAccom.campus ?? "oye")?.areas ?? []).map((a) => (
                            <option key={a} value={a}>
                              {a}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Type">
                        <input
                          type="text"
                          value={editingAccom.type ?? ""}
                          onChange={(e) => setEditingAccom({ ...editingAccom, type: e.target.value })}
                          className={inputCls}
                          placeholder="e.g. Self-contain, Room & Parlour"
                        />
                      </Field>
                      <Field label="Payment routing">
  <select
  value={editingAccom.payment_provider_override ?? "auto"}
  onChange={(e) => setEditingAccom({ ...editingAccom, payment_provider_override: e.target.value as "auto" | "korapay" | "bank" })}
  className={inputCls}
  >
  <option value="auto">Automatic: Korapay ≤ ₦200k / shared rooms</option>
  <option value="korapay">Always Korapay</option>
  <option value="bank">Always bank transfer</option>
  </select>
  </Field>
  <Field label="Assigned bank account">
  <select
  value={editingAccom.payment_bank_account_id ?? ""}
  onChange={(e) => setEditingAccom({ ...editingAccom, payment_bank_account_id: e.target.value || null })}
  className={inputCls}
  disabled={editingAccom.payment_provider_override === "korapay"}
  >
  <option value="">Use first active account</option>
  {bankAccounts.map((account) => <option key={account.id} value={account.id}>{account.label} · {account.bank_name}</option>)}
  </select>
  </Field>
  <Field label="Rooms Available">
                        <input
                          type="number"
                          value={editingAccom.rooms_available ?? 1}
                          onChange={(e) =>
                            setEditingAccom({ ...editingAccom, rooms_available: Number(e.target.value) })
                          }
                          className={inputCls}
                        />
                      </Field>
                      <Field label="Occupancy Mode — who can book this apartment">
                        <select
                          value={editingAccom.occupancy_mode ?? "both"}
                          onChange={(e) => {
                            const mode = e.target.value as "solo" | "shared" | "both"
                            // Auto-clamp max_roommates to make the modes consistent:
                            //   solo   -> always 1
                            //   shared -> at least 2 (default 2)
                            //   both   -> keep current, but at least 2 (default 4)
                            const currentMax = editingAccom.max_roommates ?? 1
                            const nextMax =
                              mode === "solo" ? 1 : mode === "shared" ? Math.max(2, currentMax) : Math.max(2, currentMax)
                            setEditingAccom({ ...editingAccom, occupancy_mode: mode, max_roommates: nextMax })
                          }}
                          className={inputCls}
                        >
                          <option value="solo">Solo only — one person, no roommates allowed</option>
                          <option value="shared">Shared only — must have 2+ roommates</option>
                          <option value="both">Flexible — student can choose solo or shared</option>
                        </select>
                      </Field>
                      <Field label="Max Roommates per Apartment (cap for shared / flexible)">
                        <select
                          value={editingAccom.max_roommates ?? 1}
                          onChange={(e) =>
                            setEditingAccom({ ...editingAccom, max_roommates: Number(e.target.value) })
                          }
                          disabled={editingAccom.occupancy_mode === "solo"}
                          className={`${inputCls} ${editingAccom.occupancy_mode === "solo" ? "opacity-50 cursor-not-allowed" : ""}`}
                        >
                          <option value={1}>1 — Solo only</option>
                          <option value={2}>2 — Up to 2 roommates</option>
                          <option value={3}>3 — Up to 3 roommates</option>
                          <option value={4}>4 — Up to 4 roommates</option>
                        </select>
                      </Field>
                      <Field label="Min Price (₦) — AI will never go below this">
                        <input
                          type="number"
                          value={editingAccom.min_price ?? 0}
                          onChange={(e) => setEditingAccom({ ...editingAccom, min_price: Number(e.target.value) })}
                          className={inputCls}
                        />
                      </Field>
                  <Field label="Max Price (₦) — Starting listed price">
                    <input
                      type="number"
                      value={editingAccom.max_price ?? 0}
                      onChange={(e) => setEditingAccom({ ...editingAccom, max_price: Number(e.target.value) })}
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Lister Commission (₦) per booking">
                    <input
                      type="number"
                      min="0"
                      value={editingAccom.lister_commission ?? 0}
                      onChange={(e) => setEditingAccom({ ...editingAccom, lister_commission: Number(e.target.value) })}
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Landlord WhatsApp">
                        <input
                          type="text"
                          value={editingAccom.landlord_whatsapp ?? ""}
                          onChange={(e) => setEditingAccom({ ...editingAccom, landlord_whatsapp: e.target.value })}
                          className={inputCls}
                          placeholder="+2348012345678"
                        />
                      </Field>
                      <Field label="Image URL">
                        <input
                          type="text"
                          value={editingAccom.image_url ?? ""}
                          onChange={(e) => setEditingAccom({ ...editingAccom, image_url: e.target.value })}
                          className={inputCls}
                          placeholder="https://..."
                        />
                      </Field>
                      <Field label="Amenities (comma-separated)">
                        <input
                          type="text"
                          value={
                            Array.isArray(editingAccom.amenities)
                              ? editingAccom.amenities.join(", ")
                              : (editingAccom.amenities ?? "")
                          }
                          onChange={(e) =>
                            setEditingAccom({ ...editingAccom, amenities: e.target.value as unknown as string[] })
                          }
                          className={inputCls}
                          placeholder="Water, Electricity, Wifi, Security"
                        />
                      </Field>
                      <Field label="Available">
                        <div className="flex items-center gap-3 h-9">
                          <button
                            onClick={() =>
                              setEditingAccom({ ...editingAccom, is_available: !editingAccom.is_available })
                            }
                            className={`w-10 h-5 rounded-full transition-colors relative ${
                              editingAccom.is_available ? "bg-cyan-500" : "bg-slate-600"
                            }`}
                          >
                            <span
                              className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${
                                editingAccom.is_available ? "left-5" : "left-0.5"
                              }`}
                            />
                          </button>
                          <span className="text-sm text-slate-300">
                            {editingAccom.is_available ? "Available" : "Unavailable"}
                          </span>
                        </div>
                      </Field>
                      <Field label="Cheap rent but far — high transport cost">
                        <div className="flex items-center gap-3 h-9">
                          <button
                            onClick={() =>
                              setEditingAccom({ ...editingAccom, high_transport: !editingAccom.high_transport })
                            }
                            className={`w-10 h-5 rounded-full transition-colors relative ${
                              editingAccom.high_transport ? "bg-amber-500" : "bg-slate-600"
                            }`}
                          >
                            <span
                              className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${
                                editingAccom.high_transport ? "left-5" : "left-0.5"
                              }`}
                            />
                          </button>
                          <span className="text-sm text-slate-300">
                            {editingAccom.high_transport ? "Shows transport warning" : "Normal"}
                          </span>
                        </div>
                      </Field>
                    </div>
                    <Field label="Description">
                      <textarea
                        value={editingAccom.description ?? ""}
                        onChange={(e) => setEditingAccom({ ...editingAccom, description: e.target.value })}
                        rows={3}
                        className={textareaCls}
                        placeholder="Describe the apartment..."
                      />
                    </Field>
                    <div className="border border-cyan-400/20 rounded-xl p-4 bg-cyan-400/3 space-y-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Bot size={15} className="text-cyan-400" />
                        <h4 className="text-cyan-400 font-semibold text-sm">TobixAI Rules for This Listing</h4>
                      </div>
                      <p className="text-slate-400 text-xs leading-relaxed">
                        Write specific instructions for TobixAI when students negotiate{" "}
                        <strong>this apartment</strong>. Examples: max discount %, payment terms, special offers,
                        what to say if asked about utilities, etc. The AI already knows the min/max prices above —
                        these rules add more context.
                      </p>
                      <textarea
                        value={editingAccom.ai_rules ?? ""}
                        onChange={(e) => setEditingAccom({ ...editingAccom, ai_rules: e.target.value })}
                        rows={6}
                        className={`${textareaCls} font-mono text-xs`}
                        placeholder={`Example rules:\n- Maximum discount allowed: 10% off the listed price\n- Full year payment upfront gets the best deal\n- Utilities (water + light) are included in the price`}
                      />
                    </div>
                    <SaveCancel onSave={saveAccom} onCancel={() => setEditingAccom(null)} />
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {accommodations.map((a) => (
                    <div key={a.id} className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-5">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="font-semibold text-white">{a.name}</h3>
                          <p className="text-slate-400 text-xs">
                            {a.location} · {a.type}
                          </p>
                        </div>
                        <span
                          className={`text-xs px-2 py-1 rounded-full font-medium ${
                            a.is_available
                              ? "bg-cyan-400/10 text-cyan-400"
                              : "bg-slate-700 text-slate-400"
                          }`}
                        >
                          {a.is_available ? "Available" : "Unavailable"}
                        </span>
                      </div>
                      <p className="text-cyan-400 text-sm font-semibold mb-1">
                        ₦{a.min_price.toLocaleString()} – ���{a.max_price.toLocaleString()}
                      </p>
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <div className="flex items-center gap-1 bg-slate-800/70 border border-slate-700 rounded-lg px-1 py-0.5">
                          <button
                            onClick={() => void adjustRooms(a.id, -1)}
                            disabled={saving || (a.rooms_available ?? 0) <= 0}
                            className="h-6 w-6 flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-700 rounded disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                            aria-label="Decrease rooms"
                            title="Decrease rooms (real-time)"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="text-xs text-white font-mono min-w-[1.5rem] text-center">
                            {a.rooms_available ?? 0}
                          </span>
                          <button
                            onClick={() => void adjustRooms(a.id, 1)}
                            disabled={saving}
                            className="h-6 w-6 flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-700 rounded disabled:opacity-40 transition-colors"
                            aria-label="Increase rooms"
                            title="Increase rooms (real-time)"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                        <p className="text-slate-500 text-xs">
                          room(s) · Max {a.max_roommates ?? 1} occupant(s)
                          {a.amenities?.length ? ` · ${a.amenities.join(", ")}` : ""}
                        </p>
                      </div>
                      {a.ai_rules && (
                        <div className="flex items-center gap-1.5 text-xs text-cyan-400/70 mb-3">
                          <Bot size={11} />
                          <span>AI rules configured</span>
                        </div>
                      )}
                      <div className="flex gap-2">
                        <button
                          onClick={() => setEditingAccom(a)}
                          className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <Pencil size={12} /> Edit
                        </button>
                        <button
                          onClick={() => void emailAccommodation(a)}
                          disabled={!a.is_available || emailingAccommodationId === a.id}
                          className="flex items-center gap-1.5 text-xs bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          title={a.is_available ? "Email this accommodation to all users" : "Make this listing available first"}
                        >
                          {emailingAccommodationId === a.id ? <Loader2 size={12} className="animate-spin" /> : <Mail size={12} />} Notify users
                        </button>
                        <button
                          onClick={() => deleteAccom(a.id)}
                          className="flex items-center gap-1.5 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                        {/* Roommate seekers toggle */}
                        {(roommateSeekersMap[a.id]?.length ?? 0) > 0 && (
                          <button
                            onClick={() => setExpandedRoommateAccom(expandedRoommateAccom === a.id ? null : a.id)}
                            className="flex items-center gap-1.5 text-xs bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 px-3 py-1.5 rounded-lg transition-colors"
                          >
                            <Users size={12} />
                            {roommateSeekersMap[a.id].length} seeking roommate
                          </button>
                        )}
                      </div>

                      {/* ===== ROOMMATE SEEKERS PANEL ===== */}
                      {expandedRoommateAccom === a.id && roommateSeekersMap[a.id] && (
                        <div className="mt-4 border-t border-slate-700/50 pt-4 space-y-3">
                          <div className="flex items-center gap-2 mb-1">
                            <Users size={13} className="text-cyan-400" />
                            <span className="text-cyan-400 text-xs font-semibold uppercase tracking-wide">
                              Roommate Seekers — {a.name}
                            </span>
                          </div>

                          {/* Group: unmatched seekers */}
                          {(() => {
                            const seekers = roommateSeekersMap[a.id]
                            const seeking = seekers.filter((s) => s.status === "seeking")
                            const matched = seekers.filter((s) => s.status === "matched")

                            return (
                              <>
                                {/* Unmatched — admin can pair manually */}
                                {seeking.length > 0 && (
                                  <div className="space-y-2">
                                    <p className="text-slate-500 text-xs">Unmatched students ({seeking.length}) — click two to match them:</p>
                                    <div className="grid grid-cols-1 gap-2">
                                      {seeking.map((s) => (
                                        <div key={s.id} className="flex items-start justify-between gap-3 bg-slate-800/60 rounded-xl px-4 py-3">
                                          <div className="space-y-0.5 min-w-0">
                                            <p className="text-white text-sm font-medium truncate">{s.full_name}</p>
                                            <p className="text-slate-400 text-xs">{s.faculty || "—"} · {s.department || "—"} · {s.level || "—"}</p>
                                            <p className="text-slate-500 text-xs">
                                              {s.gender || "—"} · {s.tribe || "—"} · {s.religion || "—"} · {s.language || "—"}
                                            </p>
                                            <p className="text-slate-500 text-xs">
                                              Open to other tribes: {s.open_to_other_tribes ? "Yes" : "No"} ·
                                              Open to other religions: {s.open_to_other_religions ? "Yes" : "No"}
                                            </p>
                                            {(s.sleep_schedule || s.study_preference) && (
                                              <p className="text-slate-500 text-xs">
                                                {s.sleep_schedule || ""} {s.sleep_schedule && s.study_preference ? "·" : ""} {s.study_preference || ""}
                                              </p>
                                            )}
                                          </div>
                                          {/* Match with another seeker */}
                                          {seeking.filter((x) => x.id !== s.id).length > 0 && (
                                            <div className="flex flex-col gap-1 shrink-0">
                                              {seeking.filter((x) => x.id !== s.id).map((other) => (
                                                <button
                                                  key={other.id}
                                                  onClick={() => adminMatchRoommates(s, other)}
                                                  disabled={saving}
                                                  className="flex items-center gap-1 text-xs bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-colors"
                                                >
                                                  <Link2 size={11} />
                                                  Match with {other.full_name.split(" ")[0]}
                                                </button>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* Matched pairs */}
                                {matched.length > 0 && (
                                  <div className="space-y-2">
                                    <p className="text-slate-500 text-xs mt-2">Matched pairs ({matched.length}):</p>
                                    {matched.map((s) => {
                                      const partner = matched.find((x) => x.id === s.matched_with)
                                      if (!partner || s.id > partner.id) return null // render once per pair
                                      const bothConfirmed = s.match_confirmed_by_user && s.match_confirmed_by_partner
                                      return (
                                        <div key={s.id} className="bg-cyan-500/5 border border-cyan-500/20 rounded-xl px-4 py-3 space-y-2">
                                          <div className="flex items-center gap-2 text-xs text-cyan-400 font-semibold">
                                            <UserCheck size={12} />
                                            {s.admin_matched ? "Admin matched" : "AI matched"}
                                          </div>
                                          <div className="grid grid-cols-2 gap-3">
                                            {[s, partner].map((person, pi) => {
                                              const confirmedField = pi === 0 ? "match_confirmed_by_user" : "match_confirmed_by_partner"
                                              const confirmed = pi === 0 ? s.match_confirmed_by_user : s.match_confirmed_by_partner
                                              return (
                                                <div key={person.id} className="space-y-0.5">
                                                  <p className="text-white text-sm font-medium">{person.full_name}</p>
                                                  <p className="text-slate-400 text-xs">{person.department || "—"} · {person.level || "—"}</p>
                                                  <p className="text-slate-500 text-xs">{person.tribe || "—"} · {person.gender || "—"}</p>
                                                  {!confirmed ? (
                                                    <button
                                                      onClick={() => confirmRoommateMatch(s, confirmedField as "match_confirmed_by_user" | "match_confirmed_by_partner")}
                                                      className="text-xs text-cyan-400 underline mt-0.5"
                                                    >
                                                      Mark as agreed
                                                    </button>
                                                  ) : (
                                                    <span className="text-xs text-emerald-400">Agreed</span>
                                                  )}
                                                </div>
                                              )
                                            })}
                                          </div>
                                          {bothConfirmed && (
                                            <div className="border-t border-cyan-500/20 pt-2 space-y-1">
                                              <p className="text-xs text-emerald-400 font-semibold">Both agreed — contacts revealed:</p>
                                              <p className="text-xs text-slate-300">{s.full_name}: <span className="text-white font-mono">{s.whatsapp}</span></p>
                                              <p className="text-xs text-slate-300">{partner.full_name}: <span className="text-white font-mono">{partner.whatsapp}</span></p>
                                            </div>
                                          )}
                                        </div>
                                      )
                                    })}
                                  </div>
                                )}
                              </>
                            )
                          })()}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ===== BLOG ===== */}
            {tab === "blog" && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold">Blog Posts</h2>
                    <p className="text-slate-500 text-xs mt-0.5">
                      Manage all blog articles. Published posts appear on the public blog page.
                    </p>
                  </div>
                  <button
                    onClick={() => setEditingBlog({ published: false, tags: [] })}
                    className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-4 py-2 rounded-xl transition-colors"
                  >
                    <Plus size={15} /> New Post
                  </button>
                </div>

                {editingBlog && (
                  <div className="bg-slate-900/80 border border-cyan-400/20 rounded-2xl p-6 space-y-4">
                    <h3 className="font-semibold text-cyan-400">{editingBlog.id ? "Edit" : "New"} Blog Post</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Title">
                        <input
                          type="text"
                          value={editingBlog.title ?? ""}
                          onChange={(e) => setEditingBlog({ ...editingBlog, title: e.target.value })}
                          className={inputCls}
                          placeholder="Post title..."
                        />
                      </Field>
                      <Field label="Slug (auto-generated if empty)">
                        <input
                          type="text"
                          value={editingBlog.slug ?? ""}
                          onChange={(e) => setEditingBlog({ ...editingBlog, slug: e.target.value })}
                          className={inputCls}
                          placeholder="post-url-slug"
                        />
                      </Field>
                      <Field label="Cover Image URL">
                        <input
                          type="text"
                          value={editingBlog.cover_image_url ?? ""}
                          onChange={(e) => setEditingBlog({ ...editingBlog, cover_image_url: e.target.value })}
                          className={inputCls}
                          placeholder="https://..."
                        />
                      </Field>
                      <Field label="Tags (comma-separated)">
                        <input
                          type="text"
                          value={
                            Array.isArray(editingBlog.tags)
                              ? editingBlog.tags.join(", ")
                              : (editingBlog.tags ?? "")
                          }
                          onChange={(e) =>
                            setEditingBlog({ ...editingBlog, tags: e.target.value as unknown as string[] })
                          }
                          className={inputCls}
                          placeholder="fuoye, web development, student life"
                        />
                      </Field>
                    </div>
                    <Field label="Excerpt (short summary shown on blog list)">
                      <textarea
                        value={editingBlog.excerpt ?? ""}
                        onChange={(e) => setEditingBlog({ ...editingBlog, excerpt: e.target.value })}
                        rows={2}
                        className={textareaCls}
                        placeholder="A short summary of the post..."
                      />
                    </Field>
                    <Field label="Content (full article — supports markdown-style writing)">
                      <textarea
                        value={editingBlog.content ?? ""}
                        onChange={(e) => setEditingBlog({ ...editingBlog, content: e.target.value })}
                        rows={12}
                        className={`${textareaCls} font-mono text-xs`}
                        placeholder="Write the full blog post here..."
                      />
                    </Field>
                    <div className="flex items-center gap-3">
                      <label className="text-slate-400 text-xs">Publish immediately</label>
                      <button
                        onClick={() => setEditingBlog({ ...editingBlog, published: !editingBlog.published })}
                        className={`w-10 h-5 rounded-full transition-colors relative ${
                          editingBlog.published ? "bg-cyan-500" : "bg-slate-600"
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${
                            editingBlog.published ? "left-5" : "left-0.5"
                          }`}
                        />
                      </button>
                    </div>
                    <SaveCancel onSave={saveBlog} onCancel={() => setEditingBlog(null)} />
                  </div>
                )}

                <div className="space-y-3">
                  {blogPosts.map((p) => (
                    <div
                      key={p.id}
                      className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-5 flex items-start justify-between gap-4"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                              p.published
                                ? "bg-cyan-400/10 text-cyan-400"
                                : "bg-slate-700 text-slate-400"
                            }`}
                          >
                            {p.published ? "Published" : "Draft"}
                          </span>
                          <span className="text-slate-600 text-xs">{p.views} views</span>
                        </div>
                        <h3 className="font-semibold text-white text-sm">{p.title}</h3>
                        <p className="text-slate-400 text-xs mt-1 line-clamp-1">{p.excerpt}</p>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {p.tags?.map((tag) => (
                            <span key={tag} className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          onClick={() => togglePublishBlog(p)}
                          className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-colors ${
                            p.published
                              ? "bg-slate-800 hover:bg-slate-700 text-slate-300"
                              : "bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400"
                          }`}
                        >
                          {p.published ? <EyeOff size={12} /> : <Eye size={12} />}
                          {p.published ? "Unpublish" : "Publish"}
                        </button>
                        <button
                          onClick={() => setEditingBlog(p)}
                          className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <Pencil size={12} /> Edit
                        </button>
                        <button
                          onClick={() => deleteBlog(p.id)}
                          className="flex items-center gap-1.5 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                  {blogPosts.length === 0 && (
                    <p className="text-slate-500 text-sm text-center py-8">
                      No blog posts yet. Click &quot;New Post&quot; to create one.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* ===== COURSES ===== */}
            {tab === "courses" && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold">Courses</h2>
                    <p className="text-slate-500 text-xs mt-0.5">
                      Manage Tobix Tech courses, their modules, and quiz questions.
                    </p>
                  </div>
                </div>

                {/* Course sub-tabs */}
                <div className="flex gap-2 border-b border-slate-800 pb-3">
                  {[
                    { id: "list" as const, label: "Course List", icon: <MonitorPlay size={13} /> },
                    { id: "modules" as const, label: "Modules", icon: <Layers size={13} /> },
                    { id: "quizzes" as const, label: "Quizzes", icon: <HelpCircle size={13} /> },
                  ].map((st) => (
                    <button
                      key={st.id}
                      onClick={() => setCourseSubTab(st.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        courseSubTab === st.id
                          ? "bg-cyan-500/15 text-cyan-400 border border-cyan-400/30"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {st.icon} {st.label}
                    </button>
                  ))}

                  {courseSubTab !== "list" && (
                    <select
                      value={selectedCourseId}
                      onChange={(e) => setSelectedCourseId(e.target.value)}
                      className="ml-auto bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-cyan-400/60"
                    >
                      <option value="">— Select a Course —</option>
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* ── COURSE LIST ── */}
                {courseSubTab === "list" && (
                  <>
                    <div className="flex justify-end">
                      <button
                        onClick={() =>
                          setEditingCourse({ is_published: false, is_featured: false, price: 0, level: "Beginner" })
                        }
                        className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-4 py-2 rounded-xl transition-colors"
                      >
                        <Plus size={15} /> Add Course
                      </button>
                    </div>

                    {editingCourse && (
                      <div className="bg-slate-900/80 border border-cyan-400/20 rounded-2xl p-6 space-y-4">
                        <h3 className="font-semibold text-cyan-400">
                          {editingCourse.id ? "Edit" : "New"} Course
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <Field label="Title">
                            <input
                              type="text"
                              value={editingCourse.title ?? ""}
                              onChange={(e) => setEditingCourse({ ...editingCourse, title: e.target.value })}
                              className={inputCls}
                              placeholder="Course title..."
                            />
                          </Field>
                          <Field label="Slug (auto-generated if empty)">
                            <input
                              type="text"
                              value={editingCourse.slug ?? ""}
                              onChange={(e) => setEditingCourse({ ...editingCourse, slug: e.target.value })}
                              className={inputCls}
                              placeholder="course-url-slug"
                            />
                          </Field>
                          <Field label="Price (₦) — 0 = Free">
                            <input
                              type="number"
                              value={editingCourse.price ?? 0}
                              onChange={(e) =>
                                setEditingCourse({ ...editingCourse, price: Number(e.target.value) })
                              }
                              className={inputCls}
                            />
                          </Field>
                          <Field label="Duration">
                            <input
                              type="text"
                              value={editingCourse.duration ?? ""}
                              onChange={(e) => setEditingCourse({ ...editingCourse, duration: e.target.value })}
                              className={inputCls}
                              placeholder="e.g. 4 weeks"
                            />
                          </Field>
                          <Field label="Level">
                            <select
                              value={editingCourse.level ?? "Beginner"}
                              onChange={(e) => setEditingCourse({ ...editingCourse, level: e.target.value })}
                              className={inputCls}
                            >
                              <option>Beginner</option>
                              <option>Intermediate</option>
                              <option>Advanced</option>
                            </select>
                          </Field>
                          <Field label="Category">
                            <input
                              type="text"
                              value={editingCourse.category ?? ""}
                              onChange={(e) => setEditingCourse({ ...editingCourse, category: e.target.value })}
                              className={inputCls}
                              placeholder="e.g. Web Development, Digital Marketing"
                            />
                          </Field>
                          <Field label="Cover Image URL">
                            <input
                              type="text"
                              value={editingCourse.cover_image_url ?? ""}
                              onChange={(e) =>
                                setEditingCourse({ ...editingCourse, cover_image_url: e.target.value })
                              }
                              className={inputCls}
                              placeholder="https://..."
                            />
                          </Field>
                          <Field label="WhatsApp Enroll Link">
                            <input
                              type="text"
                              value={editingCourse.whatsapp_link ?? ""}
                              onChange={(e) =>
                                setEditingCourse({ ...editingCourse, whatsapp_link: e.target.value })
                              }
                              className={inputCls}
                              placeholder="https://wa.me/234..."
                            />
                          </Field>
                        </div>
                        <Field label="Description">
                          <textarea
                            value={editingCourse.description ?? ""}
                            onChange={(e) => setEditingCourse({ ...editingCourse, description: e.target.value })}
                            rows={3}
                            className={textareaCls}
                            placeholder="What will students learn?"
                          />
                        </Field>
                        <div className="flex items-center gap-6">
                          <div className="flex items-center gap-3">
                            <label className="text-slate-400 text-xs">Published</label>
                            <button
                              onClick={() =>
                                setEditingCourse({
                                  ...editingCourse,
                                  is_published: !editingCourse.is_published,
                                })
                              }
                              className={`w-10 h-5 rounded-full transition-colors relative ${
                                editingCourse.is_published ? "bg-cyan-500" : "bg-slate-600"
                              }`}
                            >
                              <span
                                className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${
                                  editingCourse.is_published ? "left-5" : "left-0.5"
                                }`}
                              />
                            </button>
                          </div>
                          <div className="flex items-center gap-3">
                            <label className="text-slate-400 text-xs">Featured</label>
                            <button
                              onClick={() =>
                                setEditingCourse({
                                  ...editingCourse,
                                  is_featured: !editingCourse.is_featured,
                                })
                              }
                              className={`w-10 h-5 rounded-full transition-colors relative ${
                                editingCourse.is_featured ? "bg-cyan-500" : "bg-slate-600"
                              }`}
                            >
                              <span
                                className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${
                                  editingCourse.is_featured ? "left-5" : "left-0.5"
                                }`}
                              />
                            </button>
                          </div>
                        </div>
                        <SaveCancel onSave={saveCourse} onCancel={() => setEditingCourse(null)} />
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {courses.map((c) => (
                        <div key={c.id} className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-5">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <span
                                  className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                    c.is_published
                                      ? "bg-cyan-400/10 text-cyan-400"
                                      : "bg-slate-700 text-slate-400"
                                  }`}
                                >
                                  {c.is_published ? "Published" : "Draft"}
                                </span>
                                {c.is_featured && (
                                  <span className="flex items-center gap-1 text-xs bg-yellow-500/10 text-yellow-400 px-2 py-0.5 rounded-full">
                                    <Star size={10} /> Featured
                                  </span>
                                )}
                              </div>
                              <h3 className="font-semibold text-white text-sm">{c.title}</h3>
                              <p className="text-slate-400 text-xs mt-0.5">
                                {c.category} · {c.level} · {c.duration}
                              </p>
                              <p className="text-xs text-slate-500 mt-1">
                                {courseModules.filter((m) => m.course_id === c.id).length} module(s) ·{" "}
                                {quizzes.filter((q) => q.course_id === c.id).length} quiz question(s)
                              </p>
                            </div>
                            <span className="text-cyan-400 font-bold text-sm ml-3 shrink-0">
                              {c.price === 0 ? "Free" : `₦${c.price.toLocaleString()}`}
                            </span>
                          </div>
                          <p className="text-slate-500 text-xs line-clamp-2 mb-3">{c.description}</p>
                          <div className="flex gap-2 flex-wrap">
                            <button
                              onClick={() => setEditingCourse(c)}
                              className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition-colors"
                            >
                              <Pencil size={12} /> Edit
                            </button>
                            <button
                              onClick={() => {
                                setSelectedCourseId(c.id)
                                setCourseSubTab("modules")
                              }}
                              className="flex items-center gap-1.5 text-xs bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 px-3 py-1.5 rounded-lg transition-colors"
                            >
                              <Layers size={12} /> Modules
                            </button>
                            <button
                              onClick={() => {
                                setSelectedCourseId(c.id)
                                setCourseSubTab("quizzes")
                              }}
                              className="flex items-center gap-1.5 text-xs bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 px-3 py-1.5 rounded-lg transition-colors"
                            >
                              <HelpCircle size={12} /> Quizzes
                            </button>
                            <button
                              onClick={() => deleteCourse(c.id)}
                              className="flex items-center gap-1.5 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-3 py-1.5 rounded-lg transition-colors"
                            >
                              <Trash2 size={12} /> Delete
                            </button>
                          </div>
                        </div>
                      ))}
                      {courses.length === 0 && (
                        <p className="text-slate-500 text-sm col-span-2 text-center py-8">
                          No courses yet. Click &quot;Add Course&quot; to create one.
                        </p>
                      )}
                    </div>
                  </>
                )}

                {/* ── MODULES ── */}
                {courseSubTab === "modules" && (
                  <div className="space-y-4">
                    {!selectedCourseId ? (
                      <p className="text-slate-500 text-sm text-center py-12">
                        Select a course from the dropdown above to manage its modules.
                      </p>
                    ) : (
                      <>
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-semibold text-white">
                              Modules — <span className="text-cyan-400">{selectedCourseName}</span>
                            </h3>
                            <p className="text-slate-500 text-xs mt-0.5">
                              {modulesForCourse.length} module(s) defined. Students progress through these in order.
                            </p>
                          </div>
                          <button
                            onClick={() =>
                              setEditingModule({
                                course_id: selectedCourseId,
                                order_index: modulesForCourse.length + 1,
                                duration_minutes: 30,
                                is_free_preview: false,
                              })
                            }
                            className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-4 py-2 rounded-xl transition-colors"
                          >
                            <Plus size={15} /> Add Module
                          </button>
                        </div>

                        {editingModule && (
                          <div className="bg-slate-900/80 border border-cyan-400/20 rounded-2xl p-6 space-y-4">
                            <h3 className="font-semibold text-cyan-400">
                              {editingModule.id ? "Edit" : "New"} Module
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <Field label="Module Title">
                                <input
                                  type="text"
                                  value={editingModule.title ?? ""}
                                  onChange={(e) => setEditingModule({ ...editingModule, title: e.target.value })}
                                  className={inputCls}
                                  placeholder="e.g. Facebook Ads Manager Setup"
                                />
                              </Field>
                              <Field label="Order Index (1 = first)">
                                <input
                                  type="number"
                                  value={editingModule.order_index ?? 1}
                                  onChange={(e) =>
                                    setEditingModule({ ...editingModule, order_index: Number(e.target.value) })
                                  }
                                  className={inputCls}
                                />
                              </Field>
                              <Field label="Duration (minutes)">
                                <input
                                  type="number"
                                  value={editingModule.duration_minutes ?? 30}
                                  onChange={(e) =>
                                    setEditingModule({
                                      ...editingModule,
                                      duration_minutes: Number(e.target.value),
                                    })
                                  }
                                  className={inputCls}
                                />
                              </Field>
                              <Field label="Video URL (optional)">
                                <input
                                  type="text"
                                  value={editingModule.video_url ?? ""}
                                  onChange={(e) =>
                                    setEditingModule({ ...editingModule, video_url: e.target.value })
                                  }
                                  className={inputCls}
                                  placeholder="https://youtube.com/..."
                                />
                              </Field>
                            </div>
                            <Field label="Description (shown in module list)">
                              <textarea
                                value={editingModule.description ?? ""}
                                onChange={(e) =>
                                  setEditingModule({ ...editingModule, description: e.target.value })
                                }
                                rows={2}
                                className={textareaCls}
                                placeholder="Short overview of what this module covers..."
                              />
                            </Field>
                            <Field label="Content (full module content — markdown supported)">
                              <textarea
                                value={editingModule.content ?? ""}
                                onChange={(e) => setEditingModule({ ...editingModule, content: e.target.value })}
                                rows={10}
                                className={`${textareaCls} font-mono text-xs`}
                                placeholder="Write the full module content here. Use ## for headings, - for bullet points..."
                              />
                            </Field>
                            <div className="flex items-center gap-3">
                              <label className="text-slate-400 text-xs">Free Preview (visible without payment)</label>
                              <button
                                onClick={() =>
                                  setEditingModule({
                                    ...editingModule,
                                    is_free_preview: !editingModule.is_free_preview,
                                  })
                                }
                                className={`w-10 h-5 rounded-full transition-colors relative ${
                                  editingModule.is_free_preview ? "bg-cyan-500" : "bg-slate-600"
                                }`}
                              >
                                <span
                                  className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${
                                    editingModule.is_free_preview ? "left-5" : "left-0.5"
                                  }`}
                                />
                              </button>
                            </div>
                            <SaveCancel onSave={saveModule} onCancel={() => setEditingModule(null)} />
                          </div>
                        )}

                        <div className="space-y-3">
                          {modulesForCourse
                            .sort((a, b) => a.order_index - b.order_index)
                            .map((m) => (
                              <div
                                key={m.id}
                                className="bg-slate-900/60 border border-slate-700/50 rounded-xl p-4 flex items-center gap-4"
                              >
                                <div className="w-7 h-7 rounded-lg bg-cyan-500/10 border border-cyan-400/20 flex items-center justify-center text-cyan-400 text-xs font-bold shrink-0">
                                  {m.order_index}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <p className="text-white text-sm font-medium">{m.title}</p>
                                    {m.is_free_preview && (
                                      <span className="text-xs bg-green-500/10 text-green-400 px-1.5 py-0.5 rounded-full">
                                        Free Preview
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-slate-500 text-xs mt-0.5 line-clamp-1">{m.description}</p>
                                  <p className="text-slate-600 text-xs">{m.duration_minutes} min</p>
                                </div>
                                <div className="flex gap-2 shrink-0">
                                  <button
                                    onClick={() => setEditingModule(m)}
                                    className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition-colors"
                                  >
                                    <Pencil size={12} /> Edit
                                  </button>
                                  <button
                                    onClick={() => deleteModule(m.id)}
                                    className="flex items-center gap-1.5 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-3 py-1.5 rounded-lg transition-colors"
                                  >
                                    <Trash2 size={12} /> Delete
                                  </button>
                                </div>
                              </div>
                            ))}
                          {modulesForCourse.length === 0 && (
                            <p className="text-slate-500 text-sm text-center py-8">
                              No modules yet. Click &quot;Add Module&quot; to create the first one.
                            </p>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* ── QUIZZES ── */}
                {courseSubTab === "quizzes" && (
                  <div className="space-y-4">
                    {!selectedCourseId ? (
                      <p className="text-slate-500 text-sm text-center py-12">
                        Select a course from the dropdown above to manage its quiz questions.
                      </p>
                    ) : (
                      <>
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-semibold text-white">
                              Quiz Questions — <span className="text-cyan-400">{selectedCourseName}</span>
                            </h3>
                            <p className="text-slate-500 text-xs mt-0.5">
                              {quizzesForCourse.length} question(s). Each question has 4 options and one correct answer.
                            </p>
                          </div>
                          <button
                            onClick={() =>
                              setEditingQuiz({
                                course_id: selectedCourseId,
                                options: [
                                  { label: "", value: "a" },
                                  { label: "", value: "b" },
                                  { label: "", value: "c" },
                                  { label: "", value: "d" },
                                ],
                                correct_answer: "a",
                                order_index: quizzesForCourse.length + 1,
                              })
                            }
                            className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-4 py-2 rounded-xl transition-colors"
                          >
                            <Plus size={15} /> Add Question
                          </button>
                        </div>

                        {editingQuiz && (
                          <div className="bg-slate-900/80 border border-cyan-400/20 rounded-2xl p-6 space-y-4">
                            <h3 className="font-semibold text-cyan-400">
                              {editingQuiz.id ? "Edit" : "New"} Quiz Question
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="md:col-span-2">
                                <Field label="Question">
                                  <textarea
                                    value={editingQuiz.question ?? ""}
                                    onChange={(e) =>
                                      setEditingQuiz({ ...editingQuiz, question: e.target.value })
                                    }
                                    rows={2}
                                    className={textareaCls}
                                    placeholder="What is...?"
                                  />
                                </Field>
                              </div>
                              {["a", "b", "c", "d"].map((val, i) => (
                                <Field key={val} label={`Option ${val.toUpperCase()}`}>
                                  <input
                                    type="text"
                                    value={
                                      Array.isArray(editingQuiz.options)
                                        ? (editingQuiz.options[i] as { label: string; value: string })?.label ?? ""
                                        : ""
                                    }
                                    onChange={(e) => {
                                      const opts = Array.isArray(editingQuiz.options)
                                        ? [...editingQuiz.options]
                                        : [
                                            { label: "", value: "a" },
                                            { label: "", value: "b" },
                                            { label: "", value: "c" },
                                            { label: "", value: "d" },
                                          ]
                                      opts[i] = { label: e.target.value, value: val }
                                      setEditingQuiz({ ...editingQuiz, options: opts })
                                    }}
                                    className={inputCls}
                                    placeholder={`Option ${val.toUpperCase()}...`}
                                  />
                                </Field>
                              ))}
                              <Field label="Correct Answer">
                                <select
                                  value={editingQuiz.correct_answer ?? "a"}
                                  onChange={(e) =>
                                    setEditingQuiz({ ...editingQuiz, correct_answer: e.target.value })
                                  }
                                  className={inputCls}
                                >
                                  <option value="a">Option A</option>
                                  <option value="b">Option B</option>
                                  <option value="c">Option C</option>
                                  <option value="d">Option D</option>
                                </select>
                              </Field>
                              <Field label="Order Index">
                                <input
                                  type="number"
                                  value={editingQuiz.order_index ?? 1}
                                  onChange={(e) =>
                                    setEditingQuiz({ ...editingQuiz, order_index: Number(e.target.value) })
                                  }
                                  className={inputCls}
                                />
                              </Field>
                              <div className="md:col-span-2">
                                <Field label="Explanation (shown after answering)">
                                  <textarea
                                    value={editingQuiz.explanation ?? ""}
                                    onChange={(e) =>
                                      setEditingQuiz({ ...editingQuiz, explanation: e.target.value })
                                    }
                                    rows={3}
                                    className={textareaCls}
                                    placeholder="Explain why this is the correct answer..."
                                  />
                                </Field>
                              </div>
                            </div>
                            <SaveCancel onSave={saveQuiz} onCancel={() => setEditingQuiz(null)} />
                          </div>
                        )}

                        <div className="space-y-3">
                          {quizzesForCourse
                            .sort((a, b) => a.order_index - b.order_index)
                            .map((q, idx) => (
                              <div
                                key={q.id}
                                className="bg-slate-900/60 border border-slate-700/50 rounded-xl p-4"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex-1 min-w-0">
                                    <p className="text-white text-sm font-medium">
                                      {idx + 1}. {q.question}
                                    </p>
                                    <div className="grid grid-cols-2 gap-1 mt-2">
                                      {Array.isArray(q.options) &&
                                        q.options.map((opt) => {
                                          const o = opt as { label: string; value: string }
                                          return (
                                            <span
                                              key={o.value}
                                              className={`text-xs px-2 py-1 rounded-lg ${
                                                o.value === q.correct_answer
                                                  ? "bg-green-500/15 text-green-400 border border-green-500/30"
                                                  : "bg-slate-800 text-slate-400"
                                              }`}
                                            >
                                              {o.value.toUpperCase()}. {o.label}
                                            </span>
                                          )
                                        })}
                                    </div>
                                    {q.explanation && (
                                      <p className="text-slate-500 text-xs mt-2 italic">{q.explanation}</p>
                                    )}
                                  </div>
                                  <div className="flex gap-2 shrink-0">
                                    <button
                                      onClick={() => setEditingQuiz(q)}
                                      className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition-colors"
                                    >
                                      <Pencil size={12} /> Edit
                                    </button>
                                    <button
                                      onClick={() => deleteQuiz(q.id)}
                                      className="flex items-center gap-1.5 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-3 py-1.5 rounded-lg transition-colors"
                                    >
                                      <Trash2 size={12} /> Delete
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          {quizzesForCourse.length === 0 && (
                            <p className="text-slate-500 text-sm text-center py-8">
                              No quiz questions yet. Click &quot;Add Question&quot; to create the first one.
                            </p>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ===== ADS ===== */}
            {tab === "ads" && (
              <div className="space-y-5">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-slate-700/70 bg-slate-900/70 p-4"><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Campaigns</p><p className="mt-2 text-2xl font-bold text-white">{ads.length}</p><p className="mt-1 text-xs text-slate-400">Created promotions</p></div>
                  <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[.06] p-4"><p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">Active</p><p className="mt-2 text-2xl font-bold text-white">{ads.filter(ad => ad.is_active).length}</p><p className="mt-1 text-xs text-slate-400">Eligible before page and schedule rules</p></div>
                  <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/[.06] p-4"><p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Interstitials</p><p className="mt-2 text-2xl font-bold text-white">{ads.filter(ad => ad.is_active && ad.variant === "interstitial").length}</p><p className="mt-1 text-xs text-slate-400">3s continue · 6s auto-close · once per session</p></div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold">In-App Ads</h2>
                    <p className="text-slate-500 text-xs mt-0.5">
                      Manage site promotions without trapping visitors. Interstitials appear at most once per session, show a prominent Continue button after 3 seconds, and close automatically at 6 seconds. Pages with exams, payments and forms are excluded.
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      setEditingAd({
                        variant: "card",
                        placement: "inline",
                        frequency: 0,
                        interstitial_delay_seconds: 0,
                        max_impressions_per_session: 1,
                        is_active: true,
                        priority: 5,
                        page_target: "all",
                        cta_text: "Learn More",
                        cta_link: "https://tobixfuoye.com.ng/courses",
                        image_url: "",
                      })
                    }
                    className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-4 py-2 rounded-xl transition-colors"
                  >
                    <Plus size={15} /> Create Ad
                  </button>
                </div>

                <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-cyan-300">Placement rules</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">Choose where each ad appears, how often it repeats, and which pages can receive it. These controls are saved with each ad.</p>
                    </div>
                    <Settings2 size={18} className="shrink-0 text-cyan-400" />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                    <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-3"><span className="block font-medium text-slate-200">Inline</span><span className="mt-1 block text-slate-500">Inside content</span></div>
                    <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-3"><span className="block font-medium text-slate-200">After cards</span><span className="mt-1 block text-slate-500">Every 1 or 2</span></div>
                    <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-3"><span className="block font-medium text-slate-200">Interstitial</span><span className="mt-1 block text-slate-500">3s skip · 6s auto-close</span></div>
                    <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-3"><span className="block font-medium text-slate-200">Targeting</span><span className="mt-1 block text-slate-500">Page-specific</span></div>
                  </div>
                </div>

                {editingAd && (
                  <div className="bg-slate-900/80 border border-cyan-400/20 rounded-2xl p-6 space-y-5">
                    <h3 className="font-semibold text-cyan-400">{editingAd.id ? "Edit" : "New"} Ad</h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Headline">
                        <input
                          type="text"
                          value={editingAd.title ?? ""}
                          onChange={(e) => setEditingAd({ ...editingAd, title: e.target.value })}
                          className={inputCls}
                          placeholder="e.g. Learn Web Development at Tobix Tech"
                        />
                      </Field>
                      <Field label="Subtitle">
                        <input
                          type="text"
                          value={editingAd.subtitle ?? ""}
                          onChange={(e) => setEditingAd({ ...editingAd, subtitle: e.target.value })}
                          className={inputCls}
                          placeholder="Short supporting line..."
                        />
                      </Field>
                      <Field label="Badge Text (optional — e.g. 'New Course')">
                        <input
                          type="text"
                          value={editingAd.badge_text ?? ""}
                          onChange={(e) => setEditingAd({ ...editingAd, badge_text: e.target.value })}
                          className={inputCls}
                          placeholder="New Course, Best Seller, Limited..."
                        />
                      </Field>
                      <Field label="CTA Button Text">
                        <input
                          type="text"
                          value={editingAd.cta_text ?? ""}
                          onChange={(e) => setEditingAd({ ...editingAd, cta_text: e.target.value })}
                          className={inputCls}
                          placeholder="Enroll Now, Learn More, Get Started..."
                        />
                      </Field>
                      <Field label="CTA Link (URL)">
                        <input
                          type="text"
                          value={editingAd.cta_link ?? ""}
                          onChange={(e) => setEditingAd({ ...editingAd, cta_link: e.target.value })}
                          className={inputCls}
                          placeholder="https://tobixfuoye.com.ng/courses"
                        />
                      </Field>
                      <Field label="Ad image">
                        <div className="space-y-3">
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            disabled={uploadingAdImage}
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (file) void uploadAdImage(file)
                              e.currentTarget.value = ""
                            }}
                            className="block w-full text-sm text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-cyan-500 file:px-3 file:py-2 file:font-semibold file:text-slate-900 hover:file:bg-cyan-400 disabled:opacity-60"
                          />
                          {uploadingAdImage && (
                            <p className="flex items-center gap-2 text-xs text-cyan-400">
                              <Loader2 size={14} className="animate-spin" /> Uploading to secure storage...
                            </p>
                          )}
                          {editingAd.image_url && (
                            <div className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-800/60 p-2">
                              <Image src={editingAd.image_url} alt="Selected ad image" width={56} height={40} className="h-10 w-14 rounded-lg object-cover" unoptimized />
                              <span className="min-w-0 truncate text-xs text-slate-400">Uploaded image ready</span>
                            </div>
                          )}
                          <p className="text-xs text-slate-500">Upload an image from your device. It will be stored in R2 with a Backblaze B2 backup and attached to this ad.</p>
                        </div>
                      </Field>
                      <Field label="Variant (display style)">
                        <select
                          value={editingAd.variant ?? "card"}
                          onChange={(e) =>
                            setEditingAd({
                              ...editingAd,
                              variant: e.target.value as Ad["variant"],
                              placement: e.target.value === "interstitial" ? "interstitial" : (editingAd.placement === "interstitial" ? "inline" : editingAd.placement),
                              max_impressions_per_session: e.target.value === "interstitial" ? 1 : (editingAd.max_impressions_per_session ?? 3),
                            })
                          }
                          className={inputCls}
                        >
                          <option value="card">Card (inline content block)</option>
                          <option value="short">Short (compact inline)</option>
                          <option value="large">Large (full-width feature)</option>
                          <option value="banner">Banner (slim top strip)</option>
                          <option value="interstitial">Interstitial (auto-closes after 6s)</option>
                          <option value="floating">Floating (bottom-right popup)</option>
                        </select>
                      </Field>
                      <Field label="Placement">
                        <select value={editingAd.placement ?? "inline"} onChange={(e) => setEditingAd({ ...editingAd, placement: e.target.value })} className={inputCls}>
                          <option value="inline">Inline content</option>
                          <option value="after_card">After each card</option>
                          <option value="after_two_cards">After every two cards</option>
                          <option value="interstitial">Interstitial slot</option>
                        </select>
                      </Field>
                      <Field label="Frequency (0 = every eligible slot)">
                        <input type="number" min="0" value={editingAd.frequency ?? 0} onChange={(e) => setEditingAd({ ...editingAd, frequency: Math.max(0, Number(e.target.value)) })} className={inputCls} />
                      </Field>
                      <Field label="Legacy ad delay (interstitials use the global 3s/6s timing)">
                        <input type="number" min="0" disabled={editingAd.variant === "interstitial"} value={editingAd.interstitial_delay_seconds ?? 0} onChange={(e) => setEditingAd({ ...editingAd, interstitial_delay_seconds: Math.max(0, Number(e.target.value)) })} className={inputCls + " disabled:cursor-not-allowed disabled:opacity-50"} />
                      </Field>
                      <Field label="Max impressions per session (0 means up to 3 per session for non-interstitials)">
                        <input type="number" min="0" disabled={editingAd.variant === "interstitial"} value={editingAd.variant === "interstitial" ? 1 : (editingAd.max_impressions_per_session ?? 3)} onChange={(e) => setEditingAd({ ...editingAd, max_impressions_per_session: Math.max(0, Number(e.target.value)) })} className={inputCls + " disabled:cursor-not-allowed disabled:opacity-50"} />
                      </Field>
                      <Field label="Page Target">
                        <select value={editingAd.page_target ?? "all"} onChange={(e) => setEditingAd({ ...editingAd, page_target: e.target.value })} className={inputCls}>
                          <option value="all">All Pages</option><option value="home">Home</option><option value="accommodation">Accommodation</option><option value="talk">Talk to Tobix</option><option value="talk_post">Talk post pages</option><option value="courses">Courses</option><option value="admission">Admission</option><option value="jamb">JAMB Guide</option>
                        </select>
                      </Field>
                      <Field label="Priority (higher = shown first)">
                        <input
                          type="number"
                          value={editingAd.priority ?? 5}
                          onChange={(e) => setEditingAd({ ...editingAd, priority: Number(e.target.value) })}
                          className={inputCls}
                        />
                      </Field>
                      <Field label="Active">
                        <div className="flex items-center gap-3 h-9">
                          <button
                            onClick={() => setEditingAd({ ...editingAd, is_active: !editingAd.is_active })}
                            className={`w-10 h-5 rounded-full transition-colors relative ${
                              editingAd.is_active ? "bg-cyan-500" : "bg-slate-600"
                            }`}
                          >
                            <span
                              className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${
                                editingAd.is_active ? "left-5" : "left-0.5"
                              }`}
                            />
                          </button>
                          <span className="text-sm text-slate-300">
                            {editingAd.is_active ? "Active" : "Paused"}
                          </span>
                        </div>
                      </Field>
                    </div>

                    {/* Preview */}
                    {editingAd.title && (
                      <div className="border border-slate-700 rounded-xl p-4 bg-slate-900/50">
                        <p className="text-xs text-slate-500 mb-3 uppercase tracking-wider">Preview</p>
                        <div className="flex items-center gap-4 bg-gradient-to-r from-slate-800 to-slate-900 rounded-xl p-4 border border-cyan-400/20">
                          {editingAd.image_url && (
                            <Image
                              src={editingAd.image_url}
                              alt="Ad preview"
                              width={52}
                              height={52}
                              className="rounded-xl object-cover shrink-0"
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            {editingAd.badge_text && (
                              <span className="text-xs bg-cyan-500/15 text-cyan-400 px-2 py-0.5 rounded-full font-medium mb-1 inline-block">
                                {editingAd.badge_text}
                              </span>
                            )}
                            <p className="text-white text-sm font-semibold">{editingAd.title}</p>
                            {editingAd.subtitle && (
                              <p className="text-slate-400 text-xs mt-0.5 line-clamp-1">{editingAd.subtitle}</p>
                            )}
                          </div>
                          <span className="text-xs bg-cyan-500 text-slate-900 font-semibold px-3 py-1.5 rounded-lg shrink-0">
                            {editingAd.cta_text || "Learn More"}
                          </span>
                        </div>
                      </div>
                    )}

                    <SaveCancel onSave={saveAd} onCancel={() => setEditingAd(null)} />
                  </div>
                )}

                <div className="space-y-3">
                  {ads.map((ad) => (
                    <div
                      key={ad.id}
                      className={`bg-slate-900/60 border rounded-2xl p-5 ${
                        ad.is_active ? "border-slate-700/50" : "border-slate-800/50 opacity-60"
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        {ad.image_url && (
                          <Image
                            src={ad.image_url}
                            alt={ad.title}
                            width={48}
                            height={48}
                            className="rounded-xl object-cover shrink-0"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                ad.is_active
                                  ? "bg-cyan-400/10 text-cyan-400"
                                  : "bg-slate-700 text-slate-400"
                              }`}
                            >
                              {ad.is_active ? "Active" : "Paused"}
                            </span>
                            <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full">
                              {ad.variant}
                            </span>
                            <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full">
                              {ad.page_target === "all" ? "All pages" : ad.page_target}
                            </span>
                            <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full">{ad.placement ?? "inline"}</span>
                            <span className="text-xs text-slate-500">Priority: {ad.priority}</span>
                          </div>
                          <p className="text-white text-sm font-semibold">{ad.title}</p>
                          <p className="text-slate-400 text-xs mt-0.5 line-clamp-1">{ad.subtitle}</p>
                          <p className="text-slate-600 text-xs mt-1">
                            CTA: {ad.cta_text} → {ad.cta_link}
                          </p>
                        </div>
                        <div className="flex gap-2 shrink-0 flex-wrap justify-end">
                          <button
                            onClick={() => toggleAd(ad)}
                            className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-colors ${
                              ad.is_active
                                ? "bg-slate-800 hover:bg-slate-700 text-slate-300"
                                : "bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400"
                            }`}
                          >
                            {ad.is_active ? <EyeOff size={12} /> : <Eye size={12} />}
                            {ad.is_active ? "Pause" : "Activate"}
                          </button>
                          <button
                            onClick={() => setEditingAd(ad)}
                            className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition-colors"
                          >
                            <Pencil size={12} /> Edit
                          </button>
                          <button
                            onClick={() => deleteAd(ad.id)}
                            className="flex items-center gap-1.5 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-3 py-1.5 rounded-lg transition-colors"
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {ads.length === 0 && (
                    <p className="text-slate-500 text-sm text-center py-8">
                      No ads yet. Click &quot;Create Ad&quot; to add the first one.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* ===== EMAIL CAMPAIGNS ===== */}
            {tab === "email_campaigns" && <EmailCampaignsTab />}

            {/* ===== FACULTIES ===== */}
            {tab === "faculties" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Faculties</h2>
                  <button
                    onClick={() =>
                      setEditingFaculty({
                        color_class: "text-cyan-400",
                        border_class: "border-cyan-400/20",
                        bg_class: "bg-cyan-400/5",
                      })
                    }
                    className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-4 py-2 rounded-xl transition-colors"
                  >
                    <Plus size={15} /> Add Faculty
                  </button>
                </div>
                {editingFaculty && (
                  <div className="bg-slate-900/80 border border-cyan-400/20 rounded-2xl p-6 space-y-4">
                    <h3 className="font-semibold text-cyan-400">
                      {editingFaculty.id ? "Edit" : "New"} Faculty
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { label: "Faculty Name", key: "name" },
                        { label: "Color Class (e.g. text-cyan-400)", key: "color_class" },
                        { label: "Border Class (e.g. border-cyan-400/20)", key: "border_class" },
                        { label: "BG Class (e.g. bg-cyan-400/5)", key: "bg_class" },
                      ].map(({ label, key }) => (
                        <Field key={key} label={label}>
                          <input
                            type="text"
                            value={(editingFaculty as Record<string, string>)[key] ?? ""}
                            onChange={(e) => setEditingFaculty({ ...editingFaculty, [key]: e.target.value })}
                            className={inputCls}
                          />
                        </Field>
                      ))}
                    </div>
                    <SaveCancel onSave={saveFaculty} onCancel={() => setEditingFaculty(null)} />
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {faculties.map((f) => (
                    <div key={f.id} className="bg-slate-900/60 border border-slate-700/50 rounded-xl p-4">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-white text-sm">{f.name}</p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setEditingFaculty(f)}
                            className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition-colors"
                          >
                            <Pencil size={12} /> Edit
                          </button>
                          <button
                            onClick={() => deleteFaculty(f.id)}
                            className="flex items-center gap-1.5 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-3 py-1.5 rounded-lg transition-colors"
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        </div>
                      </div>
                      <p className="text-slate-500 text-xs mt-1">
                        {departments.filter((d) => d.faculty_id === f.id).length} department(s)
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ===== DEPARTMENTS ===== */}
            {tab === "departments" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Departments</h2>
                  <button
                    onClick={() =>
                      setEditingDept({ jamb_cutoff: 180, post_utme: 40, duration: "4 years" })
                    }
                    className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold text-sm px-4 py-2 rounded-xl transition-colors"
                  >
                    <Plus size={15} /> Add Department
                  </button>
                </div>
                {editingDept && (
                  <div className="bg-slate-900/80 border border-cyan-400/20 rounded-2xl p-6 space-y-4">
                    <h3 className="font-semibold text-cyan-400">
                      {editingDept.id ? "Edit" : "New"} Department
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Department Name">
                        <input
                          type="text"
                          value={editingDept.name ?? ""}
                          onChange={(e) => setEditingDept({ ...editingDept, name: e.target.value })}
                          className={inputCls}
                        />
                      </Field>
                      <Field label="Faculty">
                        <select
                          value={editingDept.faculty_id ?? ""}
                          onChange={(e) => setEditingDept({ ...editingDept, faculty_id: e.target.value })}
                          className={inputCls}
                        >
                          <option value="">Select Faculty</option>
                          {faculties.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="JAMB Cut-off">
                        <input
                          type="number"
                          value={editingDept.jamb_cutoff ?? 180}
                          onChange={(e) =>
                            setEditingDept({ ...editingDept, jamb_cutoff: Number(e.target.value) })
                          }
                          className={inputCls}
                        />
                      </Field>
                      <Field label="Post-UTME Score (%)">
                        <input
                          type="number"
                          value={editingDept.post_utme ?? 40}
                          onChange={(e) =>
                            setEditingDept({ ...editingDept, post_utme: Number(e.target.value) })
                          }
                          className={inputCls}
                        />
                      </Field>
                      <Field label="Duration">
                        <input
                          type="text"
                          value={editingDept.duration ?? ""}
                          onChange={(e) => setEditingDept({ ...editingDept, duration: e.target.value })}
                          className={inputCls}
                          placeholder="e.g. 4 years"
                        />
                      </Field>
                      <Field label="Career Paths (comma-separated)">
                        <input
                          type="text"
                          value={editingDept.careers ?? ""}
                          onChange={(e) => setEditingDept({ ...editingDept, careers: e.target.value })}
                          className={inputCls}
                        />
                      </Field>
                    </div>
                    <Field label="Description">
                      <textarea
                        value={editingDept.description ?? ""}
                        onChange={(e) => setEditingDept({ ...editingDept, description: e.target.value })}
                        rows={3}
                        className={textareaCls}
                      />
                    </Field>
                    <SaveCancel onSave={saveDept} onCancel={() => setEditingDept(null)} />
                  </div>
                )}
                <div className="space-y-2">
                  {departments.map((d) => (
                    <div
                      key={d.id}
                      className="bg-slate-900/60 border border-slate-700/50 rounded-xl p-4 flex items-center justify-between gap-4"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-medium">{d.name}</p>
                        <p className="text-slate-500 text-xs">
                          {faculties.find((f) => f.id === d.faculty_id)?.name} · JAMB {d.jamb_cutoff} · Post-UTME{" "}
                          {d.post_utme}% · {d.duration}
                        </p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          onClick={() => setEditingDept(d)}
                          className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <Pencil size={12} /> Edit
                        </button>
                        <button
                          onClick={() => deleteDept(d.id)}
                          className="flex items-center gap-1.5 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ===== AI PROMPTS ===== */}
            {tab === "ai_prompts" && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold">AI Prompts</h2>
                {aiPrompts.map((p) => (
                  <div key={p.id} className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-white text-sm">{p.name}</p>
                        <p className="text-slate-500 text-xs">{p.description}</p>
                      </div>
                      <button
                        onClick={() => setEditingPrompt(p)}
                        className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition-colors"
                      >
                        <Pencil size={12} /> Edit
                      </button>
                    </div>
                    {editingPrompt?.id === p.id && (
                      <div className="space-y-3">
                        <textarea
                          value={editingPrompt.prompt ?? ""}
                          onChange={(e) => setEditingPrompt({ ...editingPrompt, prompt: e.target.value })}
                          rows={14}
                          className={`${textareaCls} font-mono text-xs`}
                        />
                        <SaveCancel onSave={savePrompt} onCancel={() => setEditingPrompt(null)} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* ===== AGREEMENTS ===== */}
            {tab === "agreements" && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold">Agreement Codes</h2>
                  <p className="text-slate-500 text-xs mt-0.5">
                    {agreements.filter((a) => !a.is_verified).length} unverified agreement(s) pending.
                  </p>
                </div>
                <div className="space-y-3">
                  {agreements.map((a) => (
                    <div
                      key={a.id}
                      className="bg-slate-900/60 border border-slate-700/50 rounded-xl p-4 flex items-center justify-between gap-4"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                              a.is_verified
                                ? "bg-green-500/10 text-green-400"
                                : "bg-yellow-500/10 text-yellow-400"
                            }`}
                          >
                            {a.is_verified ? "Verified" : "Pending"}
                          </span>
                          <span className="text-slate-600 text-xs font-mono">{a.code}</span>
                        </div>
                        <p className="text-white text-sm font-medium">
                          {a.accommodation_name || "—"}
                        </p>
                        <p className="text-slate-400 text-xs">
                          {a.student_name ? `${a.student_name} · ${a.student_contact} · ` : ""}
                          ₦{(a.negotiated_price ?? a.agreed_price)?.toLocaleString() ?? "—"}
                        </p>
                        <p className="text-slate-600 text-xs mt-0.5">
                          {new Date(a.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      {!a.is_verified && (
                        <button
                          onClick={() => verifyAgreement(a.id)}
                          className="flex items-center gap-1.5 text-xs bg-green-500/10 hover:bg-green-500/20 text-green-400 px-3 py-1.5 rounded-lg transition-colors shrink-0"
                        >
                          <Check size={12} /> Verify
                        </button>
                      )}
                    </div>
                  ))}
                  {agreements.length === 0 && (
                    <p className="text-slate-500 text-sm text-center py-8">No agreement codes generated yet.</p>
                  )}
                </div>
              </div>
            )}

            {/* ===== CHAT HISTORY ===== */}
            {tab === "chat_history" && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold">Chat Histories</h2>
                  <p className="text-slate-500 text-xs mt-0.5">
                    All student negotiation conversations with TobixAI.
                  </p>
                </div>
                <div className="space-y-3">
                  {chatHistories.map((ch) => (
                    <div
                      key={ch.id}
                      className="bg-slate-900/60 border border-slate-700/50 rounded-xl p-4"
                    >
                      <div
                        className="flex items-center justify-between cursor-pointer"
                        onClick={() => setExpandedChat(expandedChat === ch.id ? null : ch.id)}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-white text-sm font-medium">{ch.accommodation_name}</p>
                          <p className="text-slate-500 text-xs">
                            Session: {ch.session_id?.slice(0, 8)}... ·{" "}
                            {Array.isArray(ch.messages) ? ch.messages.length : 0} messages ·{" "}
                            {new Date(ch.updated_at).toLocaleDateString()}
                          </p>
                        </div>
                        {expandedChat === ch.id ? (
                          <ChevronUp size={16} className="text-slate-400 shrink-0" />
                        ) : (
                          <ChevronDown size={16} className="text-slate-400 shrink-0" />
                        )}
                      </div>
                      {expandedChat === ch.id && Array.isArray(ch.messages) && (
                        <div className="mt-4 space-y-2 border-t border-slate-800 pt-4 max-h-64 overflow-y-auto">
                          {(ch.messages as { role: string; content?: string; parts?: { type: string; text: string }[] }[]).map((m, i) => {
                            // Support both plain `content` string and AI SDK `parts` array format
                            const rawText = m.parts
                              ? m.parts.filter((p) => p.type === "text").map((p) => p.text).join("")
                              : (m.content ?? "")
                            // Strip internal system tags like [ROOMMATE_PROFILE:{...}], [IMAGE:...], [VIDEO:...]
                            // so they don't pollute the admin chat view
                            const cleanText = rawText
                              .replace(/\[ROOMMATE_PROFILE:\s*\{[\s\S]*?\}\]/g, "[Roommate profile registered]")
                              .replace(/\[IMAGE:\s*https?:\/\/[^\]]+\]/g, "[Image]")
                              .replace(/\[VIDEO:\s*https?:\/\/[^\]]+\]/g, "[Video]")
                              .trim()
                            return (
                              <div
                                key={i}
                                className={`text-xs px-3 py-2 rounded-lg ${
                                  m.role === "user"
                                    ? "bg-slate-800 text-slate-300 ml-auto text-right max-w-[80%]"
                                    : "bg-cyan-500/10 text-cyan-300 max-w-[80%]"
                                }`}
                              >
                                <span className="font-semibold block mb-0.5 capitalize">{m.role}</span>
                                {cleanText}
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                  {chatHistories.length === 0 && (
                    <p className="text-slate-500 text-sm text-center py-8">No chat histories yet.</p>
                  )}
                </div>
              </div>
            )}

            {/* ===== PARTNER APPLICATIONS ===== */}
            {tab === "partner_applications" && (
              <div className="flex flex-col gap-4 md:flex-row md:gap-6 md:h-[calc(100vh-200px)]">
                {/* Applications list — hidden on mobile when a detail is selected */}
                <div className={`md:w-80 md:shrink-0 flex flex-col gap-3 md:overflow-y-auto ${selectedPartnerApp ? "hidden md:flex" : "flex"}`}>
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-white">Partner Applications</h2>
                    <button onClick={fetchAll} className="text-slate-400 hover:text-white p-1">
                      <RefreshCw size={14} />
                    </button>
                  </div>
                  {/* Filter */}
                  <div className="flex gap-1">
                    {(["all", "pending", "approved", "rejected"] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setPartnerFilter(f)}
                        className={`flex-1 text-xs py-1.5 rounded-lg capitalize transition-colors ${
                          partnerFilter === f
                            ? "bg-cyan-500/20 text-cyan-400 border border-cyan-400/30"
                            : "bg-slate-800/60 text-slate-400 hover:text-white"
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                  {partnerApplications
                    .filter((a) => partnerFilter === "all" || a.status === partnerFilter)
                    .map((app) => (
                      <button
                        key={app.id}
                        onClick={() => selectPartnerApp(app)}
                        className={`w-full text-left bg-slate-900/60 border rounded-xl p-3 transition-colors ${
                          selectedPartnerApp?.id === app.id
                            ? "border-cyan-400/40 bg-cyan-500/5"
                            : "border-slate-700/50 hover:border-slate-600 active:bg-slate-800"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="text-white text-sm font-medium truncate">{app.hostel_name}</p>
                            <p className="text-slate-500 text-xs truncate">{app.applicant_name}</p>
                            <p className="text-slate-600 text-xs">{new Date(app.created_at).toLocaleDateString()}</p>
                          </div>
                          <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full border ${
                            app.status === "pending" ? "bg-yellow-400/10 border-yellow-400/30 text-yellow-400" :
                            app.status === "approved" ? "bg-green-400/10 border-green-400/30 text-green-400" :
                            "bg-red-400/10 border-red-400/30 text-red-400"
                          }`}>
                            {app.status}
                          </span>
                        </div>
                      </button>
                    ))}
                  {partnerApplications.filter((a) => partnerFilter === "all" || a.status === partnerFilter).length === 0 && (
                    <p className="text-slate-500 text-sm text-center py-8">No {partnerFilter !== "all" ? partnerFilter : ""} applications.</p>
                  )}
                </div>

                {/* Application detail panel — full screen on mobile */}
                {selectedPartnerApp ? (
                  <div className="flex-1 md:overflow-y-auto space-y-4">
                    {/* Back button (mobile only) */}
                    <button
                      onClick={() => setSelectedPartnerApp(null)}
                      className="md:hidden flex items-center gap-2 text-slate-400 hover:text-white text-sm mb-1"
                    >
                      <ChevronDown size={14} className="rotate-90" /> Back to list
                    </button>
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-white font-bold text-lg truncate">{selectedPartnerApp.hostel_name}</h3>
                        <p className="text-slate-400 text-sm">{selectedPartnerApp.applicant_name} · {selectedPartnerApp.applicant_email}</p>
                        <p className="text-slate-500 text-xs">{selectedPartnerApp.applicant_phone} · WhatsApp: {selectedPartnerApp.landlord_whatsapp}</p>
                      </div>
                      <span className={`shrink-0 text-xs px-3 py-1 rounded-full border ${
                        selectedPartnerApp.status === "pending" ? "bg-yellow-400/10 border-yellow-400/30 text-yellow-400" :
                        selectedPartnerApp.status === "approved" ? "bg-green-400/10 border-green-400/30 text-green-400" :
                        "bg-red-400/10 border-red-400/30 text-red-400"
                      }`}>
                        {selectedPartnerApp.status}
                      </span>
                    </div>

                    {/* Details */}
                    <div className="bg-slate-900/60 border border-slate-700/40 rounded-xl p-4 grid grid-cols-2 gap-3 text-sm">
                      {[
                        ["Location", selectedPartnerApp.location],
                        ["Type", selectedPartnerApp.type],
                        ["Price Range", `NGN ${selectedPartnerApp.min_price.toLocaleString()} – ${selectedPartnerApp.max_price.toLocaleString()}`],
                        ["Rooms", String(selectedPartnerApp.rooms_available)],
                        ["Amenities", (selectedPartnerApp.amenities ?? []).join(", ") || "None"],
                      ].map(([label, value]) => (
                        <div key={label}>
                          <span className="text-slate-500 text-xs block">{label}</span>
                          <span className="text-slate-200 text-xs">{value}</span>
                        </div>
                      ))}
                      {selectedPartnerApp.description && (
                        <div className="col-span-2">
                          <span className="text-slate-500 text-xs block">Description</span>
                          <span className="text-slate-200 text-xs">{selectedPartnerApp.description}</span>
                        </div>
                      )}
                    </div>

                    {/* Approve / Reject — only show if pending */}
                    {selectedPartnerApp.status === "pending" && (
                      <div className="bg-slate-900/60 border border-slate-700/40 rounded-xl p-4 space-y-3">
                        <h4 className="text-white font-semibold text-sm">Review Decision</h4>
                        <textarea
                          value={adminNotesInput}
                          onChange={(e) => setAdminNotesInput(e.target.value)}
                          placeholder="Admin notes (optional — shown to applicant)..."
                          rows={2}
                          className={textareaCls}
                        />
                        <div className="flex gap-3">
                          <button
                            onClick={() => updatePartnerStatus(selectedPartnerApp, "approved", adminNotesInput)}
                            disabled={saving}
                            className="flex-1 bg-green-500/20 hover:bg-green-500/30 text-green-400 border border-green-400/30 font-semibold text-sm py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2"
                          >
                            <Check size={14} /> Approve & List
                          </button>
                          <button
                            onClick={() => updatePartnerStatus(selectedPartnerApp, "rejected", adminNotesInput)}
                            disabled={saving}
                            className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-400/20 font-semibold text-sm py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2"
                          >
                            <X size={14} /> Reject
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Show admin notes if already actioned */}
                    {selectedPartnerApp.status !== "pending" && selectedPartnerApp.admin_notes && (
                      <div className="bg-slate-900/60 border border-slate-700/40 rounded-xl p-4">
                        <h4 className="text-slate-400 text-xs mb-1">Admin Notes</h4>
                        <p className="text-slate-200 text-sm">{selectedPartnerApp.admin_notes}</p>
                      </div>
                    )}

                    {/* Media Upload */}
                    <div className="bg-slate-900/60 border border-slate-700/40 rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-white font-semibold text-sm flex items-center gap-2">
                          <Upload size={14} className="text-cyan-400" /> Media
                        </h4>
                        {/* Tab toggle */}
                        <div className="flex gap-1 bg-slate-800 rounded-lg p-0.5">
                          {(["upload", "link"] as const).map((t) => (
                            <button
                              key={t}
                              onClick={() => setMediaUploadTab(t)}
                              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors capitalize ${
                                mediaUploadTab === t
                                  ? "bg-cyan-500/20 text-cyan-400"
                                  : "text-slate-400 hover:text-white"
                              }`}
                            >
                              {t === "upload" ? "Upload File" : "Paste URL"}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Existing media preview */}
                      {(mediaImgUrls || mediaVideoUrl || mediaExtraFiles) && (
                        <div className="space-y-3 rounded-xl border border-slate-700/50 bg-slate-950/40 p-3">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Uploaded by this user</p>
                          {mediaImgUrls && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              {mediaImgUrls.split(",").map((u, i) => u.trim() && (
                                <a key={i} href={u.trim()} target="_blank" rel="noreferrer" className="group overflow-hidden rounded-lg border border-slate-700/50">
                                  <img src={u.trim()} alt={`Uploaded accommodation photo ${i + 1}`} className="h-20 w-full object-cover transition-transform group-hover:scale-105" />
                                </a>
                              ))}
                            </div>
                          )}
                          {mediaVideoUrl && (
                            <video src={mediaVideoUrl} controls className="w-full rounded-lg border border-slate-700/50 max-h-48" />
                          )}
                          {mediaExtraFiles && (
                            <div className="flex flex-col gap-1">
                              {mediaExtraFiles.split(",").map((u, i) => u.trim() && (
                                <a key={i} href={u.trim()} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs text-cyan-400 hover:text-cyan-300">
                                  <FileText size={13} /> Uploaded file {i + 1}
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {mediaUploadTab === "upload" ? (
                        <div className="space-y-2">
                          {/* Images upload */}
                          <div>
                            <label className="text-slate-400 text-xs mb-1.5 flex items-center gap-1.5"><ImageIcon size={11} /> Photos</label>
                            <button
                              onClick={() => adminImgInputRef.current?.click()}
                              disabled={uploadingMedia}
                              className="w-full border-2 border-dashed border-slate-700 hover:border-cyan-400/50 rounded-xl py-4 flex flex-col items-center gap-1.5 text-slate-500 hover:text-slate-300 transition-colors"
                            >
                              {uploadingMedia ? <Loader2 size={18} className="animate-spin text-cyan-400" /> : <ImageIcon size={18} />}
                              <span className="text-xs">Choose photos from device</span>
                            </button>
                            <input
                              ref={adminImgInputRef}
                              type="file"
                              accept="image/*"
                              multiple
                              className="hidden"
                              onChange={(e) => adminUploadFiles(e.target.files, "images")}
                            />
                          </div>
                          {/* Video upload */}
                          <div>
                            <label className="text-slate-400 text-xs mb-1.5 flex items-center gap-1.5"><Video size={11} /> Video</label>
                            <button
                              onClick={() => adminVideoInputRef.current?.click()}
                              disabled={uploadingMedia}
                              className="w-full border-2 border-dashed border-slate-700 hover:border-cyan-400/50 rounded-xl py-4 flex flex-col items-center gap-1.5 text-slate-500 hover:text-slate-300 transition-colors"
                            >
                              {uploadingMedia ? <Loader2 size={18} className="animate-spin text-cyan-400" /> : <Video size={18} />}
                              <span className="text-xs">Choose video from device</span>
                            </button>
                            <input
                              ref={adminVideoInputRef}
                              type="file"
                              accept="video/*"
                              className="hidden"
                              onChange={(e) => adminUploadFiles(e.target.files, "video")}
                            />
                          </div>
                          {/* Additional files upload */}
                          <div>
                            <label className="text-slate-400 text-xs mb-1.5 flex items-center gap-1.5"><FileText size={11} /> Additional Files</label>
                            <button
                              onClick={() => adminFileInputRef.current?.click()}
                              disabled={uploadingMedia}
                              className="w-full border-2 border-dashed border-slate-700 hover:border-cyan-400/50 rounded-xl py-4 flex flex-col items-center gap-1.5 text-slate-500 hover:text-slate-300 transition-colors"
                            >
                              {uploadingMedia ? <Loader2 size={18} className="animate-spin text-cyan-400" /> : <FileText size={18} />}
                              <span className="text-xs">Choose files from device</span>
                            </button>
                            <input
                              ref={adminFileInputRef}
                              type="file"
                              multiple
                              className="hidden"
                              onChange={(e) => adminUploadFiles(e.target.files, "files")}
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div>
                            <label className="text-slate-400 text-xs mb-1 flex items-center gap-1.5"><ImageIcon size={11} /> Image URLs (comma-separated)</label>
                            <input value={mediaImgUrls} onChange={(e) => setMediaImgUrls(e.target.value)} placeholder="https://..., https://..." className={inputCls} />
                          </div>
                          <div>
                            <label className="text-slate-400 text-xs mb-1 flex items-center gap-1.5"><Video size={11} /> Video URL</label>
                            <input value={mediaVideoUrl} onChange={(e) => setMediaVideoUrl(e.target.value)} placeholder="https://..." className={inputCls} />
                          </div>
                          <div>
                            <label className="text-slate-400 text-xs mb-1 flex items-center gap-1.5"><FileText size={11} /> File URLs (comma-separated)</label>
                            <input value={mediaExtraFiles} onChange={(e) => setMediaExtraFiles(e.target.value)} placeholder="https://..." className={inputCls} />
                          </div>
                        </div>
                      )}

                      <button
                        disabled={uploadingMedia || saving}
                        onClick={() => {
                          const imgUrls = mediaImgUrls.split(",").map((s) => s.trim()).filter(Boolean)
                          const videoUrl = mediaVideoUrl.trim() || undefined
                          const extraFiles = mediaExtraFiles.split(",").map((s) => s.trim()).filter(Boolean)
                          updatePartnerMedia(selectedPartnerApp.id, {
                            image_urls: imgUrls,
                            video_url: videoUrl,
                            additional_files: extraFiles,
                          })
                        }}
                        className="w-full bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-900 font-semibold text-sm py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2"
                      >
                        {saving ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                        Save Media to Listing
                      </button>
                    </div>

                    {/* AI Rules */}
                    <div className="bg-slate-900/60 border border-slate-700/40 rounded-xl p-4 space-y-3">
                      <h4 className="text-white font-semibold text-sm flex items-center gap-2">
                        <Bot size={14} className="text-cyan-400" /> AI Negotiation Rules
                      </h4>
                      <textarea
                        value={editingAppRules}
                        onChange={(e) => setEditingAppRules(e.target.value)}
                        rows={4}
                        placeholder="e.g. Accept all offers above NGN 60,000. Highlight the security feature. Do not negotiate below NGN 55,000."
                        className={textareaCls}
                      />
                      <button
                        onClick={() => savePartnerAiRules(selectedPartnerApp.id)}
                        disabled={saving}
                        className="bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-900 font-semibold text-sm px-4 py-2 rounded-xl transition-colors flex items-center gap-2"
                      >
                        <Check size={13} /> Save AI Rules
                      </button>
                    </div>

                    {/* Chat with partner */}
                    <div className="bg-slate-900/60 border border-slate-700/40 rounded-xl overflow-hidden flex flex-col" style={{ height: 320 }}>
                      <div className="px-4 py-3 border-b border-slate-700/50 flex items-center justify-between">
                        <span className="text-white text-sm font-medium flex items-center gap-2">
                          <MessageCircle size={13} className="text-cyan-400" /> Chat with Partner
                        </span>
                        <button onClick={() => loadPartnerMessages(selectedPartnerApp.id)} className="text-slate-400 hover:text-white p-1">
                          <RefreshCw size={12} />
                        </button>
                      </div>
                      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
                        {partnerMessages.length === 0 ? (
                          <p className="text-slate-600 text-xs text-center py-6">No messages yet.</p>
                        ) : partnerMessages.map((m) => (
                          <div key={m.id} className={`flex ${m.sender === "admin" ? "justify-end" : "justify-start"}`}>
                            <div className={`max-w-[80%] rounded-xl px-3 py-2 text-xs ${
                              m.sender === "admin"
                                ? "bg-cyan-500 text-slate-900 font-medium"
                                : "bg-slate-800 text-slate-200 border border-slate-700/50"
                            }`}>
                              {m.sender === "partner" && <p className="text-slate-400 font-semibold mb-0.5">Partner</p>}
                              <p>{m.message}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="px-3 py-2 border-t border-slate-700/50 flex gap-2">
                        <input
                          value={partnerAdminMsg}
                          onChange={(e) => setPartnerAdminMsg(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendPartnerAdminMessage(selectedPartnerApp.id) } }}
                          placeholder="Reply to partner..."
                          className="flex-1 bg-slate-800 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-cyan-400/50"
                        />
                        <button
                          onClick={() => sendPartnerAdminMessage(selectedPartnerApp.id)}
                          className="bg-cyan-500 hover:bg-cyan-400 text-slate-900 rounded-xl px-3 py-2 transition-colors"
                        >
                          <Send size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="hidden md:flex flex-1 items-center justify-center">
                    <div className="text-center">
                      <Building2 size={36} className="text-slate-700 mx-auto mb-3" />
                      <p className="text-slate-500 text-sm">Select an application to review</p>
                    </div>
                  </div>
                )}
              </div>
            )}
  {tab === "community" && <CommunityTab initialConfig={communityConfig} />}
  {tab === "payment_receipts" && <PaymentReceiptsTab />}

  {/* ===== SITE SETTINGS ===== */}
  {tab === "settings" && (
              <div className="space-y-8 max-w-2xl">
                <div>
                  <h2 className="text-lg font-bold">Site Settings</h2>
                  <p className="text-slate-500 text-xs mt-0.5">
                    Global settings that affect content across the entire website.
                  </p>
                </div>

                {/* Academic Year Card */}
                <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-5">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center shrink-0">
                      <GraduationCap size={18} className="text-cyan-400" />
                    </div>
                    <div>
                      <h3 className="text-white font-semibold text-sm">Academic Year</h3>
                      <p className="text-slate-500 text-xs mt-0.5 leading-relaxed">
                        This value is shown on the JAMB Guide, Admission cut-off marks page, accommodation FAQ, and all structured data schemas. Change it once here and it updates everywhere automatically.
                      </p>
                    </div>
                  </div>

                  <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-4 space-y-1">
                    <p className="text-xs text-slate-400">Current active academic year</p>
                    <p className="text-cyan-400 font-bold text-xl">{academicYear}</p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-slate-400 text-xs block">New Academic Year</label>
                    <div className="flex gap-3">
                      <input
                        className={inputCls + " flex-1"}
                        value={academicYearInput}
                        onChange={(e) => setAcademicYearInput(e.target.value)}
                        placeholder="e.g. 2027/2028"
                        onKeyDown={(e) => { if (e.key === "Enter") saveAcademicYear() }}
                      />
                      <button
                        onClick={saveAcademicYear}
                        disabled={saving || academicYearInput === academicYear}
                        className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-900 font-semibold text-sm px-5 py-2 rounded-xl transition-colors"
                      >
                        <Check size={14} /> {saving ? "Saving..." : "Update"}
                      </button>
                    </div>
                    <p className="text-slate-600 text-xs">Format: YYYY/YYYY — e.g. 2026/2027 or 2027/2028</p>
                  </div>

                  <div className="border-t border-slate-700 pt-4 space-y-2">
                    <p className="text-xs text-slate-500 font-medium">This updates the following pages:</p>
                    <div className="grid grid-cols-1 gap-1.5">
                      {[
                        "/jamb-guide — badge, guide heading",
                        "/admission — page title, FAQ questions, dataset schema",
                        "/accommodation — FAQ answers about rent",
                        "All structured data (JSON-LD) schemas site-wide",
                      ].map((item) => (
                        <div key={item} className="flex items-center gap-2 text-xs text-slate-400">
                          <Check size={11} className="text-cyan-500 shrink-0" />
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Payment Fee Controls */}
                <div className="bg-slate-900 border border-cyan-500/20 rounded-2xl p-6 space-y-5">
                  <div>
                    <h3 className="text-white font-semibold text-sm">Accommodation Payment Fees</h3>
                    <p className="text-slate-500 text-xs mt-1 leading-relaxed">Set fixed NGN charges used by the Korapay checkout. Leave a field blank or 0 to disable that charge.</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      ["Platform fee", platformFee, setPlatformFee, "platform fee"],
                      ["VAT rate (%)", vatFee, setVatFee, "e.g. 7.5"],
                      ["Korapay processing fee", korapayFee, setKorapayFee, "processing fee"],
                    ].map(([label, value, setter, placeholder]) => (
                      <label key={label as string} className="space-y-1.5">
                        <span className="text-slate-400 text-xs">{label as string}</span>
                        <input
                          type="number"
                          min="0"
                          inputMode="numeric"
                          value={value as string}
                          onChange={(e) => (setter as (value: string) => void)(e.target.value)}
                          placeholder={placeholder as string}
                          className={inputCls}
                        />
                      </label>
                    ))}
                  </div>
                  <button onClick={saveFeeSettings} disabled={feeSaving} className="bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-900 font-semibold text-sm px-5 py-2.5 rounded-xl">{feeSaving ? "Saving..." : "Save payment fees"}</button>
                </div>

                <div className="bg-slate-900 border border-cyan-500/20 rounded-2xl p-6 space-y-5">
  <div><h3 className="text-white font-semibold text-sm">Bank transfer accounts</h3><p className="text-slate-500 text-xs mt-1">Configure up to three accounts. Bank receipts remain private and require admin approval.</p></div>
  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
  {([["label", "Label"], ["bankName", "Bank name"], ["accountName", "Account name"], ["accountNumber", "10-digit account number"]] as const).map(([key, label]) => <input key={key} value={bankAccountForm[key]} onChange={(e) => setBankAccountForm({ ...bankAccountForm, [key]: e.target.value })} placeholder={label} className={inputCls} inputMode={key === "accountNumber" ? "numeric" : undefined} />)}
  </div>
  <button onClick={saveBankAccount} disabled={bankSaving || bankAccounts.length >= 3} className="bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-900 font-semibold text-sm px-5 py-2.5 rounded-xl">{bankSaving ? "Saving..." : bankAccounts.length >= 3 ? "Three accounts configured" : "Add bank account"}</button>
  {bankAccounts.length > 0 && <div className="space-y-2">{bankAccounts.map((account) => <div key={account.id} className="flex items-center justify-between border border-slate-800 rounded-xl px-3 py-2 text-xs"><span className="text-slate-300">{account.label} · {account.bank_name} · {account.account_number}</span><span className={account.is_active ? "text-emerald-400" : "text-slate-500"}>{account.is_active ? "Active" : "Inactive"}</span></div>)}</div>}
  </div>

  {/* New Listings Toggle Card */}
                <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-5">
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${listingsOpen ? "bg-emerald-500/10" : "bg-red-500/10"}`}>
                      <Building2 size={18} className={listingsOpen ? "text-emerald-400" : "text-red-400"} />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-white font-semibold text-sm">New Hostel Listings</h3>
                      <p className="text-slate-500 text-xs mt-0.5 leading-relaxed">
                        Control whether partners (owners, agents, students) can submit new hostel listing applications. When turned off, the listing form is blocked and no new applications can be submitted.
                      </p>
                    </div>
                  </div>

                  <div className={`flex items-center justify-between rounded-xl p-4 border ${listingsOpen ? "bg-emerald-500/5 border-emerald-500/30" : "bg-red-500/5 border-red-500/30"}`}>
                    <div>
                      <p className={`font-semibold text-sm ${listingsOpen ? "text-emerald-400" : "text-red-400"}`}>
                        {listingsOpen ? "Open — accepting new listings" : "Closed — new listings blocked"}
                      </p>
                      <p className="text-slate-500 text-xs mt-0.5">
                        {listingsOpen
                          ? "Partners can submit new hostel listing applications right now."
                          : "The listing form is currently disabled. No new applications will go through."}
                      </p>
                    </div>
                    <div className="shrink-0 ml-4">
                      <button
                        onClick={() => toggleListings(!listingsOpen)}
                        disabled={togglingListings}
                        className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none disabled:opacity-50 ${listingsOpen ? "bg-emerald-500" : "bg-slate-600"}`}
                        aria-label="Toggle new listings"
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${listingsOpen ? "translate-x-6" : "translate-x-1"}`}
                        />
                      </button>
                    </div>
                  </div>

                  <div className="border-t border-slate-700 pt-4 space-y-2">
                    <p className="text-xs text-slate-500 font-medium">When closed, this affects:</p>
                    <div className="grid grid-cols-1 gap-1.5">
                      {[
                        "/list-hostel — form is hidden, closed notice is shown",
                        "/api/hostel-partner/apply — returns 503 for any POST request",
                      ].map((item) => (
                        <div key={item} className="flex items-center gap-2 text-xs text-slate-400">
                          <AlertCircle size={11} className="text-red-400 shrink-0" />
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* ===== ROOMMATE MATCHING TAB ===== */}
        {tab === "roommate_matching" && (() => {
          const allSeekers = roommateSeekersAll
          const uniqueAccoms = Array.from(new Set(allSeekers.map((s) => s.accommodation_id))).map((id) => ({
            id,
            name: allSeekers.find((s) => s.accommodation_id === id)?.accommodation_name ?? id,
          }))
          const filtered = allSeekers.filter((s) => {
            const matchStatus = rmStatusFilter === "all" || s.status === rmStatusFilter
            const matchAccom = rmAccomFilter === "all" || s.accommodation_id === rmAccomFilter
            const q = rmSearch.toLowerCase()
            const matchSearch =
              !q ||
              s.full_name?.toLowerCase().includes(q) ||
              s.faculty?.toLowerCase().includes(q) ||
              s.department?.toLowerCase().includes(q) ||
              s.gender?.toLowerCase().includes(q) ||
              s.tribe?.toLowerCase().includes(q)
            return matchStatus && matchAccom && matchSearch
          })
          const seekingCount = allSeekers.filter((s) => s.status === "seeking").length
          const matchedCount = allSeekers.filter((s) => s.status === "matched").length
          const expiredCount = allSeekers.filter((s) => s.status === "expired").length
          const statusColor = (s: RoommateSeeker["status"]) =>
            s === "seeking" ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20"
            : s === "matched" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
            : "bg-slate-700/50 text-slate-400 border-slate-600"

          return (
            <div className="space-y-6">
              {/* Unmatch modal — optional reason, stays on after close for audit trail */}
              {rmUnmatchTarget && (
                <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
                  <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-md space-y-5">
                    <div className="flex items-center gap-3">
                      <X size={18} className="text-amber-400" />
                      <h3 className="font-bold text-white text-base">Unmatch Roommate</h3>
                    </div>
                    <div className="bg-slate-800 rounded-xl p-3 space-y-1">
                      <p className="font-semibold text-white text-sm truncate">{rmUnmatchTarget.full_name}</p>
                      <p className="text-slate-400 text-xs truncate">{rmUnmatchTarget.accommodation_name}</p>
                      {rmUnmatchTarget.matched_with && (() => {
                        const partner = allSeekers.find((s) => s.id === rmUnmatchTarget.matched_with)
                        return partner ? (
                          <p className="text-slate-500 text-xs">Currently matched with <span className="text-white">{partner.full_name}</span> ({partner.accommodation_name})</p>
                        ) : null
                      })()}
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs text-slate-400 font-medium">Reason (optional)</label>
                      <textarea
                        value={rmUnmatchReason}
                        onChange={(e) => setRmUnmatchReason(e.target.value.slice(0, 500))}
                        placeholder="e.g. Seekers are at different apartments, conflicting schedules, user request…"
                        rows={3}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white placeholder:text-slate-600 resize-none focus:outline-none focus:border-amber-500/50"
                      />
                      <p className="text-xs text-slate-500">
                        Both users will see this reason in their AI chat. Leave blank for a generic unmatch notice.
                      </p>
                    </div>
                    <div className="flex gap-3">
                      <button
                        onClick={() => void confirmUnmatch()}
                        disabled={saving}
                        className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-900 font-semibold text-sm py-2.5 rounded-xl transition-colors disabled:opacity-60"
                      >
                        {saving ? "Unmatching..." : "Confirm Unmatch"}
                      </button>
                      <button
                        onClick={closeUnmatchModal}
                        disabled={saving}
                        className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-sm py-2.5 rounded-xl transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Confirm match modal */}
              {rmConfirmModal && rmSelectedA && rmSelectedB && (
                <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
                  <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-md space-y-5">
                    <div className="flex items-center gap-3">
                      <Heart size={18} className="text-rose-400" />
                      <h3 className="font-bold text-white text-base">Confirm Roommate Match</h3>
                    </div>
                    <p className="text-slate-400 text-sm">You are about to manually match:</p>
                    <div className="grid grid-cols-2 gap-3">
                      {[rmSelectedA, rmSelectedB].map((s) => (
                        <div key={s.id} className="bg-slate-800 rounded-xl p-3 space-y-1">
                          <p className="font-semibold text-white text-sm truncate">{s.full_name}</p>
                          <p className="text-slate-400 text-xs">{s.gender} · {s.department ?? s.faculty ?? "—"}</p>
                          <p className="text-slate-400 text-xs">{s.level ?? "—"} level</p>
                          <p className="text-emerald-400 text-xs">{s.whatsapp}</p>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-slate-500">Both seekers will be marked as matched. Contact them via WhatsApp to confirm before proceeding.</p>
                    <div className="flex gap-3">
                      <button
                        onClick={() => void manualMatchRoommates(rmSelectedA, rmSelectedB)}
                        disabled={saving}
                        className="flex-1 bg-rose-500 hover:bg-rose-400 text-white font-semibold text-sm py-2.5 rounded-xl transition-colors"
                      >
                        {saving ? "Matching..." : "Confirm Match"}
                      </button>
                      <button
                        onClick={() => { setRmConfirmModal(false); setRmSelectedA(null); setRmSelectedB(null) }}
                        className="flex-1 bg-slate-700 hover:bg-slate-600 text-white text-sm py-2.5 rounded-xl transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Heart size={18} className="text-rose-400" /> Roommate Matching
                  </h2>
                  <p className="text-slate-400 text-xs mt-1">View, match, and manage all students seeking roommates across all accommodations.</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => void runMatcherNow()}
                    disabled={rmRunningMatcher}
                    className="flex items-center gap-2 bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white text-xs px-4 py-2 rounded-xl transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                    title="Scans every seeker and proposes compatible matches. Safe to run anytime."
                  >
                    {rmRunningMatcher ? (
                      <>
                        <Loader2 size={13} className="animate-spin" /> Matching...
                      </>
                    ) : (
                      <>
                        <Sparkles size={13} /> Run matcher now
                      </>
                    )}
                  </button>
                  <button onClick={fetchAll} className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs px-4 py-2 rounded-xl transition-colors">
                    <RefreshCw size={13} /> Refresh
                  </button>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Seeking", count: seekingCount, color: "text-cyan-400", bg: "bg-cyan-500/10 border border-cyan-500/20" },
                  { label: "Matched", count: matchedCount, color: "text-emerald-400", bg: "bg-emerald-500/10 border border-emerald-500/20" },
                  { label: "Expired", count: expiredCount, color: "text-slate-400", bg: "bg-slate-700/50 border border-slate-600" },
                ].map((stat) => (
                  <div key={stat.label} className={`rounded-xl p-4 text-center ${stat.bg}`}>
                    <p className={`text-2xl font-bold ${stat.color}`}>{stat.count}</p>
                    <p className="text-slate-400 text-xs mt-0.5">{stat.label}</p>
                  </div>
                ))}
              </div>

              {/* Filters */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input className={inputCls + " pl-8"} placeholder="Search name, faculty, department, gender, tribe..." value={rmSearch} onChange={(e) => setRmSearch(e.target.value)} />
                </div>
                <select className={inputCls + " w-full sm:w-44"} value={rmStatusFilter} onChange={(e) => setRmStatusFilter(e.target.value as typeof rmStatusFilter)}>
                  <option value="all">All statuses</option>
                  <option value="seeking">Seeking</option>
                  <option value="matched">Matched</option>
                  <option value="expired">Expired</option>
                </select>
                <select className={inputCls + " w-full sm:w-52"} value={rmAccomFilter} onChange={(e) => setRmAccomFilter(e.target.value)}>
                  <option value="all">All accommodations</option>
                  {uniqueAccoms.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>

              {/* Selection hint */}
              {rmSelectedA && !rmSelectedB && (
                <div className="flex items-center gap-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl px-4 py-3">
                  <AlertCircle size={15} className="text-cyan-400 shrink-0" />
                  <p className="text-cyan-300 text-sm">
                    <span className="font-semibold">{rmSelectedA.full_name}</span> selected — click &quot;Match with&quot; on another seeker to pair them.
                  </p>
                  <button onClick={() => setRmSelectedA(null)} className="ml-auto text-slate-400 hover:text-white">
                    <X size={14} />
                  </button>
                </div>
              )}

              {/* Seeker cards */}
              {filtered.length === 0 ? (
                <div className="text-center py-16 text-slate-500">
                  <Users2 size={40} className="mx-auto mb-3 text-slate-700" />
                  <p className="font-medium">No seekers found</p>
                  <p className="text-xs mt-1">Adjust filters or wait for students to register via the accommodation AI chat.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filtered.map((seeker) => {
                    const isSelectedA = rmSelectedA?.id === seeker.id
                    const matchedWith = seeker.matched_with ? allSeekers.find((s) => s.id === seeker.matched_with) : null
                    return (
                      <div key={seeker.id} className={`bg-slate-800/60 border rounded-2xl p-4 transition-all ${isSelectedA ? "border-cyan-400/60 ring-1 ring-cyan-400/20" : "border-slate-700"}`}>
                        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                          {/* Avatar + name */}
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            {seeker.photo_url ? <img src={seeker.photo_url} alt="" className="w-10 h-10 rounded-full object-cover shrink-0" /> : <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center shrink-0 text-slate-300 font-bold text-sm uppercase">
                              {seeker.full_name?.[0] ?? "?"}
                            </div>}
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-semibold text-white text-sm truncate">{seeker.full_name}</p>
                                <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${statusColor(seeker.status)}`}>{seeker.status}</span>
                                {seeker.admin_matched && <span className="text-xs px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">admin match</span>}
                              </div>
                              <p className="text-slate-400 text-xs mt-0.5 truncate">{seeker.accommodation_name}</p>
                            </div>
                          </div>

                          {/* Profile chips */}
                          <div className="flex flex-wrap gap-1.5 flex-1">
                            {[seeker.gender, seeker.level ? `${seeker.level} Level` : null, seeker.faculty, seeker.department, seeker.tribe, seeker.religion, seeker.sleep_schedule, seeker.study_preference]
                              .filter(Boolean).map((val, i) => (
                              <span key={i} className="text-xs bg-slate-700/60 text-slate-300 px-2 py-0.5 rounded-full">{val}</span>
                            ))}
                            {seeker.open_to_other_tribes && <span className="text-xs bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full">Open tribe</span>}
                            {seeker.open_to_other_religions && <span className="text-xs bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full">Open religion</span>}
                            {seeker.budget_negotiated != null && <span className="text-xs bg-amber-500/10 text-amber-300 px-2 py-0.5 rounded-full">Budget ₦{Number(seeker.budget_negotiated).toLocaleString()}</span>}
                          </div>
                          {seeker.bio && <p className="mt-2 text-xs text-slate-400 sm:col-span-2">About: {seeker.bio}</p>}

                          {/* Action buttons */}
                          <div className="flex flex-wrap sm:flex-col gap-1.5 shrink-0">
                            <a href={`https://wa.me/${seeker.whatsapp?.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer"
                              className="flex items-center gap-1.5 text-xs bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400 px-3 py-1.5 rounded-lg transition-colors">
                              <Phone size={11} /> WhatsApp
                            </a>
                            {seeker.status === "seeking" && !rmSelectedA && (
                              <button onClick={() => setRmSelectedA(seeker)}
                                className="flex items-center gap-1.5 text-xs bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 px-3 py-1.5 rounded-lg transition-colors">
                                <Heart size={11} /> Select A
                              </button>
                            )}
                            {seeker.status === "seeking" && rmSelectedA && !isSelectedA && (
                              <button onClick={() => { setRmSelectedB(seeker); setRmConfirmModal(true) }}
                                className="flex items-center gap-1.5 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-3 py-1.5 rounded-lg transition-colors">
                                <Heart size={11} /> Match with
                              </button>
                            )}
                            {seeker.status === "matched" && (
                              <button onClick={() => openUnmatchModal(seeker)}
                                className="flex items-center gap-1.5 text-xs bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 px-3 py-1.5 rounded-lg transition-colors">
                                <X size={11} /> Unmatch
                              </button>
                            )}
                            {seeker.status === "seeking" && (
                              <button onClick={() => void expireRoommateSeeker(seeker.id)}
                                className="flex items-center gap-1.5 text-xs bg-slate-700/60 hover:bg-slate-600 text-slate-400 px-3 py-1.5 rounded-lg transition-colors">
                                <X size={11} /> Expire
                              </button>
                            )}
                            <button onClick={() => void deleteRoommateSeeker(seeker.id)}
                              className="flex items-center gap-1.5 text-xs bg-rose-500/5 hover:bg-rose-500/20 text-rose-500 px-3 py-1.5 rounded-lg transition-colors">
                              <Trash2 size={11} /> Delete
                            </button>
                          </div>
                        </div>

                        {/* Match consent feedback row */}
                        {seeker.status === "matched" && matchedWith && (
                          <div className="mt-3 pt-3 border-t border-slate-700 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <Heart size={12} className="text-rose-400 shrink-0" />
                              <span className="text-xs text-slate-400">Matched with</span>
                              <span className="text-xs font-semibold text-white">{matchedWith.full_name}</span>
                              <span className="text-xs text-slate-500">({matchedWith.gender} · {matchedWith.department ?? matchedWith.faculty})</span>
                              {seeker.match_proposed_by === "system" && (
                                <span className="text-xs bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded-full border border-cyan-500/20">auto-matched</span>
                              )}
                              {seeker.admin_matched && (
                                <span className="text-xs bg-rose-500/10 text-rose-400 px-2 py-0.5 rounded-full border border-rose-500/20">admin match</span>
                              )}
                            </div>
                            {/* Consent status feed */}
                            <div className="flex flex-wrap gap-2 items-center">
                              {/* User A consent */}
                              {(() => {
                                const consent = seeker.user_consent
                                const colors = consent === "agreed"
                                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                  : consent === "disagreed"
                                  ? "bg-red-500/10 text-red-400 border-red-500/20"
                                  : "bg-slate-700 text-slate-400 border-slate-600"
                                return (
                                  <span className={`text-xs px-2 py-0.5 rounded-full border ${colors}`}>
                                    {seeker.full_name.split(" ")[0]}: {consent ?? "pending"}
                                  </span>
                                )
                              })()}
                              {/* Partner consent */}
                              {(() => {
                                const consent = matchedWith.user_consent
                                const colors = consent === "agreed"
                                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                  : consent === "disagreed"
                                  ? "bg-red-500/10 text-red-400 border-red-500/20"
                                  : "bg-slate-700 text-slate-400 border-slate-600"
                                return (
                                  <span className={`text-xs px-2 py-0.5 rounded-full border ${colors}`}>
                                    {matchedWith.full_name.split(" ")[0]}: {consent ?? "pending"}
                                  </span>
                                )
                              })()}
                              {/* Overall outcome badge */}
                              {seeker.user_consent === "agreed" && matchedWith.user_consent === "agreed" && (
                                <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30 font-medium">Both agreed</span>
                              )}
                              {(seeker.user_consent === "disagreed" || matchedWith.user_consent === "disagreed") && (
                                <span className="text-xs bg-red-500/20 text-red-300 px-2 py-0.5 rounded-full border border-red-500/30 font-medium">Declined</span>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Footer: date + contact */}
                        <div className="mt-2 flex items-center gap-4 text-xs text-slate-500">
                          <span>Registered: {new Date(seeker.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}</span>
                          {seeker.whatsapp && <span className="text-slate-400">WA: {seeker.whatsapp}</span>}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })()}

        {/* =================================================================
             BOOKING GROUPS TAB — every confirmed booking grouped by code.
             Solo bookings show one slot; shared show 2..4 slots with
             per-person payment status. This is what the WhatsApp landlord
             bot will read from to verify payment sessions.
        ================================================================= */}
        {tab === "booking_groups" && (() => {
          const filtered = bookingGroups.filter((g) => {
            if (bgStatusFilter !== "all" && g.status !== bgStatusFilter) return false
            if (bgSearch.trim()) {
              const q = bgSearch.toLowerCase().trim()
              if (
                !g.group_code.toLowerCase().includes(q) &&
                !(g.accommodation_name ?? "").toLowerCase().includes(q)
              ) return false
            }
            return true
          })

          const statusStyle = (s: BookingGroupSummary["status"]) => {
            switch (s) {
              case "forming":   return "bg-amber-500/10 text-amber-400 border-amber-500/20"
              case "complete":  return "bg-sky-500/10 text-sky-400 border-sky-500/20"
              case "paid":      return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
              case "cancelled": return "bg-slate-700 text-slate-400 border-slate-600"
              case "expired":   return "bg-rose-500/10 text-rose-400 border-rose-500/20"
              default:          return "bg-slate-700 text-slate-400 border-slate-600"
            }
          }

          return (
            <div className="space-y-6">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Users2 size={18} className="text-cyan-400" /> Booking Groups
                  </h2>
                  <p className="text-slate-400 text-sm">
                    Every confirmed accommodation deal. Solo = 1 slot. Shared = up to 4 slots,
                    each with its own person code like <span className="font-mono text-cyan-400">TBX4K9-1</span>.
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative">
                    <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      value={bgSearch}
                      onChange={(e) => setBgSearch(e.target.value)}
                      placeholder="Search by code or apartment..."
                      className="bg-slate-900/80 border border-slate-700 rounded-xl text-sm pl-8 pr-3 py-1.5 focus:outline-none focus:border-cyan-400/50"
                    />
                  </div>
                  <select
                    value={bgStatusFilter}
                    onChange={(e) => setBgStatusFilter(e.target.value as typeof bgStatusFilter)}
                    className="bg-slate-900/80 border border-slate-700 rounded-xl text-sm px-3 py-1.5 focus:outline-none focus:border-cyan-400/50"
                  >
                    <option value="all">All statuses</option>
                    <option value="forming">Forming</option>
                    <option value="complete">Complete</option>
                    <option value="paid">Paid</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="expired">Expired</option>
                  </select>
                  <button
                    onClick={fetchAll}
                    className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    <RefreshCw size={12} /> Refresh
                  </button>
                </div>
              </div>

              {filtered.length === 0 ? (
                <div className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-10 text-center">
                  <Users2 size={28} className="mx-auto text-slate-600 mb-2" />
                  <p className="font-medium">No booking groups yet</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Groups are created automatically when a student confirms a deal with TobixAI.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {filtered.map((group) => {
                    const slots = bookingSlots[group.id] ?? []
                    const isOpen = expandedBookingGroup === group.id
                    const paidPct = group.max_occupants > 0
                      ? Math.round((group.paid_count / group.max_occupants) * 100)
                      : 0

                    return (
                      <div key={group.id} className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-5">
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-mono text-lg font-bold text-cyan-400 tracking-wider">
                                {group.group_code}
                              </span>
                              <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${statusStyle(group.status)}`}>
                                {group.status}
                              </span>
                            </div>
                            <p className="text-sm text-white truncate">{group.accommodation_name ?? "Unknown apartment"}</p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Created {new Date(group.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}
                              {" · "}
                              Expires {new Date(group.expires_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-emerald-400 font-semibold text-sm">
                              ₦{(group.total_price ?? 0).toLocaleString()}
                            </p>
                            <p className="text-xs text-slate-500">total / year</p>
                          </div>
                        </div>

                        {/* Occupancy bar */}
                        <div className="mb-3">
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="text-slate-400">
                              {group.current_occupants}/{group.max_occupants} occupant{group.max_occupants > 1 ? "s" : ""}
                            </span>
                            <span className="text-slate-400">
                              {group.paid_count}/{group.max_occupants} paid · ₦{group.amount_collected.toLocaleString()}
                            </span>
                          </div>
                          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-cyan-400 transition-all"
                              style={{ width: `${paidPct}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            onClick={() => setExpandedBookingGroup(isOpen ? null : group.id)}
                            className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition-colors"
                          >
                            {isOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                            {isOpen ? "Hide slots" : `View ${slots.length} slot${slots.length === 1 ? "" : "s"}`}
                          </button>
                          <a
                            href={`/booking/${group.group_code}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-xs bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 px-3 py-1.5 rounded-lg transition-colors"
                          >
                            <Eye size={12} /> Public page
                          </a>
                        </div>

                        {isOpen && (
                          <div className="mt-4 border-t border-slate-700/50 pt-4 space-y-2">
                            {slots.length === 0 ? (
                              <p className="text-xs text-slate-500">No slots linked yet.</p>
                            ) : slots
                              .slice()
                              .sort((a, b) => (a.slot_number ?? 0) - (b.slot_number ?? 0))
                              .map((s) => (
                                <div key={s.id} className="bg-slate-950/50 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3">
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono text-sm text-cyan-300">{s.code}</span>
                                      <span className="text-xs text-slate-500">slot {s.slot_number ?? "?"}</span>
                                    </div>
                                    <p className="text-xs text-slate-400 truncate">
                                      {s.occupant_name ?? s.verified_by_name ?? "Not named yet"}
                                      {s.occupant_whatsapp ? ` · ${s.occupant_whatsapp}` : ""}
                                    </p>
                                  </div>
                                  <div className="text-right shrink-0 flex flex-col items-end gap-1">
                                    <p className="text-xs text-slate-400">
                                      ₦{(s.share_amount ?? 0).toLocaleString()}
                                    </p>
                                    <span
                                      className={`text-[10px] px-2 py-0.5 rounded-full border inline-block ${
                                        s.payment_status === "paid"
                                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                          : s.payment_status === "refunded"
                                          ? "bg-slate-700 text-slate-400 border-slate-600"
                                          : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                                      }`}
                                    >
                                      {s.payment_status ?? "unpaid"}
                                    </span>
                                    {s.payment_status !== "paid" && s.payment_status !== "refunded" && (
                                      <button
                                        onClick={() => void markCodePaid(s.id, s.code)}
                                        disabled={saving}
                                        className="flex items-center gap-1 text-[10px] bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-md transition-colors disabled:opacity-50"
                                        title="Manually mark this slot as paid (cash / bank transfer)"
                                      >
                                        <BadgeCheck size={10} /> Mark paid
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })()}

        {/* =================================================================
             ESCROW & STAFF TAB
             Manage Tobix staff (inspection agents) and run escrow actions
             (release funds / refund / assign staff / set inspection hours)
             on booking groups that have one or more paid slots.
             The whole tab lives in ./escrow-staff-tab.tsx to keep this
             file manageable.
           ================================================================= */}
        {tab === "escrow" && <EscrowStaffTab />}

        {/* Room Requests — student demand-signal / vote system. Lives in
            ./accommodation-requests-tab.tsx; reads from /api/accommodation/request/admin
            and lets staff browse, filter and update request status. */}
        {tab === "accommodation_requests" && <AccommodationRequestsTab />}

        {/* Merges — pending booking-group merge proposals + admin force-merge
            tool. Reads/writes /api/admin/merge. Use to combine two bookings on
            the same listing into one shared group when students agree off-AI. */}
        {tab === "merges" && <MergesTab />}

        {/* Talk to Tobix — community discussion board. Create posts that
          Google can index, reply to student comments as Tobix, moderate
          (hide / delete) abusive content. Lives in ./talk-tab.tsx. */}
        {tab === "talk" && <TalkTab />}

        {tab === "learning_library" && <LearningLibraryTab />}
        {tab === "student_feedback" && <StudentFeedbackTab />}
        {tab === "media_storage" && <MediaStorageTab />}

        {/* Cutoff Marks — Manage JAMB cut-off marks for all departments in real-time.
          Updates are reflected immediately across the site. */}
        {tab === "cutoff_marks" && <CutoffMarksTab />}

        {/* Security — Manage access code and settings PIN. Protected by
          settings PIN verification before any changes can be made. */}
        {tab === "security" && <SecurityTab />}

        </main>
        </div>
        </div>
        )
}

      
