import Script from "next/script"

/**
 * Generative Engine Optimization (GEO) — structured data helpers.
 *
 * Each preset emits a Schema.org JSON-LD block using Next.js `Script`
 * with strategy "afterInteractive". AI crawlers (GPTBot, ClaudeBot,
 * PerplexityBot, Google-Extended) read these blocks as gospel when
 * composing answers, so they must be:
 *   - factually accurate (pulled from live data where possible)
 *   - page-specific (not generic boilerplate)
 *   - machine-addressable (every entity gets an `@id`)
 *
 * Naming convention: <XxxLd /> — suffix makes the intent obvious.
 */

const BASE = "https://tobixtech.name.ng"

// ---------- tiny base wrapper ----------
function JsonLd({ id, data }: { id: string; data: Record<string, unknown> }) {
  return (
    <Script
      id={id}
      type="application/ld+json"
      strategy="afterInteractive"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  )
}

// =====================================================================
// FAQ — THE single highest-leverage schema for AI citations.
// Use on admission, jamb-guide, accommodation, course pages.
// =====================================================================
export interface FaqItem {
  question: string
  answer: string
}

export function FaqLd({ id = "schema-faq", items }: { id?: string; items: FaqItem[] }) {
  return (
    <JsonLd
      id={id}
      data={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: items.map((it) => ({
          "@type": "Question",
          name: it.question,
          acceptedAnswer: { "@type": "Answer", text: it.answer },
        })),
      }}
    />
  )
}

// =====================================================================
// Article — for blog posts. Signals freshness (the single biggest AI
// ranking factor after accuracy) via datePublished + dateModified.
// =====================================================================
export interface ArticleLdProps {
  id?: string
  url: string
  headline: string
  description: string
  image?: string
  datePublished: string // ISO
  dateModified?: string // ISO
  authorName?: string
  keywords?: string[]
}

export function ArticleLd({
  id = "schema-article",
  url,
  headline,
  description,
  image,
  datePublished,
  dateModified,
  authorName = "Ikeh Dominion",
  keywords,
}: ArticleLdProps) {
  return (
    <JsonLd
      id={id}
      data={{
        "@context": "https://schema.org",
        "@type": "Article",
        "@id": `${url}#article`,
        headline,
        description,
        image: image ? [image] : undefined,
        datePublished,
        dateModified: dateModified ?? datePublished,
        author: {
          "@type": "Person",
          name: authorName,
          url: `${BASE}/about`,
        },
        publisher: {
          "@type": "Organization",
          name: "Tobix Technology",
          url: BASE,
          logo: {
            "@type": "ImageObject",
            url: "https://qostiwggpzrf0n5i.public.blob.vercel-storage.com/1002834394-dmIxWDzCRXfYkPAI0aJxHDDrEtbN24.jpg",
          },
        },
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
        keywords: keywords?.join(", "),
      }}
    />
  )
}

// =====================================================================
// Course — for every /courses/* page. Huge lever for AI to
// recommend Tobix when users ask "best Google Ads course for Nigerians"
// or similar queries.
// =====================================================================
export interface CourseLdProps {
  id?: string
  url: string
  name: string
  description: string
  image?: string
  price?: number
  currency?: string
  durationHours?: number
  level?: "Beginner" | "Intermediate" | "Advanced"
  language?: string
}

export function CourseLd({
  id = "schema-course",
  url,
  name,
  description,
  image,
  price,
  currency = "NGN",
  durationHours,
  level = "Beginner",
  language = "en",
}: CourseLdProps) {
  return (
    <JsonLd
      id={id}
      data={{
        "@context": "https://schema.org",
        "@type": "Course",
        "@id": `${url}#course`,
        name,
        description,
        image,
        url,
        provider: {
          "@type": "Organization",
          "@id": `${BASE}#organization`,
          name: "Tobix Technology",
          sameAs: BASE,
        },
        inLanguage: language,
        educationalLevel: level,
        // Required for rich results: at least one hasCourseInstance
        hasCourseInstance: {
          "@type": "CourseInstance",
          courseMode: "Online",
          courseWorkload: durationHours ? `PT${durationHours}H` : undefined,
          inLanguage: language,
        },
        // offers — only include if we actually have a price
        offers:
          price != null
            ? {
                "@type": "Offer",
                price: price.toString(),
                priceCurrency: currency,
                availability: "https://schema.org/InStock",
                url,
              }
            : undefined,
      }}
    />
  )
}

// =====================================================================
// EducationalOrganization — FUOYE entity. Lets AI disambiguate
// "FUOYE" as a real institution and know Tobix is a student resource
// about that institution.
// =====================================================================
export function FuoyeLd({ id = "schema-fuoye" }: { id?: string } = {}) {
  return (
    <JsonLd
      id={id}
      data={{
        "@context": "https://schema.org",
        "@type": "CollegeOrUniversity",
        "@id": "https://fuoye.edu.ng#org",
        name: "Federal University Oye-Ekiti",
        alternateName: "FUOYE",
        url: "https://fuoye.edu.ng",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Oye-Ekiti",
          addressRegion: "Ekiti State",
          addressCountry: "NG",
        },
        subjectOf: {
          "@type": "WebSite",
          name: "Tobix Technology — FUOYE Student Resource",
          url: BASE,
        },
      }}
    />
  )
}

// =====================================================================
// RealEstateListing — used on accommodation listing pages so AI can
// answer "cheap accommodation near FUOYE under ₦200k" queries with
// actual live Tobix listings.
// =====================================================================
export interface AccommodationLdProps {
  id?: string
  url: string
  name: string
  description: string
  price: number
  currency?: string
  image?: string
  address?: string
  amenities?: string[]
}

export function AccommodationLd({
  id,
  url,
  name,
  description,
  price,
  currency = "NGN",
  image,
  address,
  amenities,
}: AccommodationLdProps) {
  return (
    <JsonLd
      id={id ?? `schema-accommodation-${Buffer.from(url).toString("base64").slice(0, 8)}`}
      data={{
        "@context": "https://schema.org",
        "@type": "Accommodation",
        "@id": `${url}#accommodation`,
        name,
        description,
        url,
        image,
        address: address
          ? {
              "@type": "PostalAddress",
              streetAddress: address,
              addressLocality: "Oye-Ekiti",
              addressRegion: "Ekiti State",
              addressCountry: "NG",
            }
          : undefined,
        amenityFeature: amenities?.map((a) => ({
          "@type": "LocationFeatureSpecification",
          name: a,
          value: true,
        })),
        offers: {
          "@type": "Offer",
          price: price.toString(),
          priceCurrency: currency,
          availability: "https://schema.org/InStock",
          url,
        },
      }}
    />
  )
}

// =====================================================================
// Breadcrumb — per-page. Complements the sitewide one in layout.tsx.
// =====================================================================
export interface BreadcrumbItem {
  name: string
  url: string
}

export function BreadcrumbLd({
  id = "schema-breadcrumb-page",
  items,
}: {
  id?: string
  items: BreadcrumbItem[]
}) {
  return (
    <JsonLd
      id={id}
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((it, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: it.name,
          item: it.url,
        })),
      }}
    />
  )
}

// =====================================================================
// EducationalOrganization — Tobix Technology itself, marked up as the
// definitive Nigerian student-resource org for FUOYE. Goes in the root
// layout so EVERY page on the site signals "this is the FUOYE student
// authority" to Google and AI crawlers. Adds a `knowsAbout` array of
// the long-tail topics we cover (admission, accommodation, JAMB, etc.)
// so AI overviews cite Tobix when users ask those exact questions.
// =====================================================================
export function TobixEducationalOrgLd({
  id = "schema-edu-org",
}: { id?: string } = {}) {
  return (
    <JsonLd
      id={id}
      data={{
        "@context": "https://schema.org",
        "@type": "EducationalOrganization",
        "@id": `${BASE}#educational-organization`,
        name: "Tobix Technology",
        alternateName: ["Tobix Tech", "TobixTech FUOYE"],
        url: BASE,
        logo: `${BASE}/tobix-logo.jpg`,
        slogan: "FUOYE student tools — accommodation, JAMB, cut-offs, community",
        description:
          "Tobix Technology is the leading Nigerian student-resource platform for Federal University Oye-Ekiti (FUOYE). We provide an AI-powered accommodation finder, verified hostel listings, JAMB cut-off marks for every department, a step-by-step admission guide, and the Talk-to-Tobix community board where current FUOYE students answer real questions from incoming applicants.",
        founder: {
          "@type": "Person",
          name: "Ikeh Dominion",
          url: `${BASE}/about`,
        },
        foundingDate: "2019",
        areaServed: [
          { "@type": "Place", name: "Federal University Oye-Ekiti" },
          { "@type": "Place", name: "Oye-Ekiti, Ekiti State, Nigeria" },
          { "@type": "Country", name: "Nigeria" },
        ],
        address: {
          "@type": "PostalAddress",
          addressLocality: "Oye-Ekiti",
          addressRegion: "Ekiti State",
          addressCountry: "NG",
        },
        knowsAbout: [
          "FUOYE accommodation",
          "FUOYE cut-off marks",
          "FUOYE JAMB requirements",
          "FUOYE post-UTME",
          "FUOYE departments",
          "FUOYE faculties",
          "Oye-Ekiti hostels",
          "student accommodation Nigeria",
          "JAMB registration 2026",
          "FUOYE admission process",
          "FUOYE roommate matching",
          "FUOYE student life",
        ],
        sameAs: [
          "https://github.com/TobixTech",
          "https://x.com/tobixtechnology",
          "https://linkedin.com/company/tobix-technology",
        ],
        // Cross-link to the FUOYE entity so Google understands the
        // relationship: Tobix is *about* FUOYE, not the same entity.
        parentOrganization: {
          "@type": "CollegeOrUniversity",
          name: "Federal University Oye-Ekiti",
          alternateName: "FUOYE",
          url: "https://fuoye.edu.ng",
        },
      }}
    />
  )
}

// =====================================================================
// DiscussionForumPosting — for individual /talk/[slug] threads. Tells
// Google "this is a Q&A discussion thread" so it qualifies for the
// "Discussions and forums" rich result that Google rolled out for
// long-tail student queries.
// =====================================================================
export interface DiscussionForumLdProps {
  id?: string
  url: string
  headline: string
  body: string
  datePublished: string
  dateModified?: string
  authorName?: string
  commentCount?: number
  likeCount?: number
  comments?: Array<{
    text: string
    datePublished: string
    authorName: string
    isAdmin?: boolean
    upvoteCount?: number
  }>
}

export function DiscussionForumLd({
  id = "schema-discussion",
  url,
  headline,
  body,
  datePublished,
  dateModified,
  authorName = "Ikeh Dominion",
  commentCount,
  likeCount,
  comments,
}: DiscussionForumLdProps) {
  return (
    <JsonLd
      id={id}
      data={{
        "@context": "https://schema.org",
        "@type": "DiscussionForumPosting",
        "@id": `${url}#thread`,
        url,
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
        headline,
        articleBody: body,
        datePublished,
        dateModified: dateModified ?? datePublished,
        author: {
          "@type": "Person",
          name: authorName,
          url: `${BASE}/about`,
        },
        publisher: {
          "@type": "Organization",
          name: "Tobix Technology",
          url: BASE,
        },
        interactionStatistic: [
          commentCount != null && {
            "@type": "InteractionCounter",
            interactionType: "https://schema.org/CommentAction",
            userInteractionCount: commentCount,
          },
          likeCount != null && {
            "@type": "InteractionCounter",
            interactionType: "https://schema.org/LikeAction",
            userInteractionCount: likeCount,
          },
        ].filter(Boolean),
        comment: comments?.map((c) => ({
          "@type": "Comment",
          text: c.text,
          datePublished: c.datePublished,
          author: {
            "@type": c.isAdmin ? "Organization" : "Person",
            name: c.authorName,
          },
          upvoteCount: c.upvoteCount ?? 0,
        })),
      }}
    />
  )
}

// =====================================================================
// HowTo — for guides like /jamb-guide. AI assistants explicitly prefer
// HowTo schema when the user's question starts with "how do I...".
// =====================================================================
export interface HowToStep {
  name: string
  text: string
  url?: string
}

export function HowToLd({
  id = "schema-howto",
  name,
  description,
  totalTime,
  steps,
}: {
  id?: string
  name: string
  description: string
  totalTime?: string // ISO 8601 duration, e.g. "PT2H"
  steps: HowToStep[]
}) {
  return (
    <JsonLd
      id={id}
      data={{
        "@context": "https://schema.org",
        "@type": "HowTo",
        name,
        description,
        totalTime,
        step: steps.map((s, i) => ({
          "@type": "HowToStep",
          position: i + 1,
          name: s.name,
          text: s.text,
          url: s.url,
        })),
      }}
    />
  )
}
