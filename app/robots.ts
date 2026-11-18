import type { MetadataRoute } from "next"

/**
 * Robots.txt — now GEO-aware (Generative Engine Optimization).
 *
 * Beyond classic search bots (Google, Bing), we now explicitly welcome
 * the AI assistant crawlers that actually decide whether tobixfuoye.com.ng
 * gets cited inside ChatGPT, Claude, Perplexity, Gemini, Grok, etc.
 *
 * These bots each read /robots.txt first. If a site does NOT explicitly
 * allow them, many modern AI engines treat that as "opted out" and will
 * skip the domain when composing answers. We opt in aggressively because
 * Tobix is a student resource and being cited IS the whole goal.
 */
export default function robots(): MetadataRoute.Robots {
  const publicAllow = [
    "/",
    "/accommodation",
    "/admission",
    "/jamb-guide",
    "/community",
    "/exam-practice",
    "/exam-practice/exams/",
    "/exam-practice/sets/",
    "/exam-practice/course/",
    "/study-resources",
    "/student-tools",
    "/about",
    "/about-authority",
    "/skills",
    "/projects",
    "/projects/frixtalk",
    "/projects/mobix-tv",
    "/courses",
    "/courses/",
    "/blog",
    "/blog/",
    "/tobix-ai",
    "/contact",
    "/become-tutor",
    // Machine-readable AI assets — make extra-sure they're crawlable
    "/llms.txt",
    "/llms-full.txt",
    "/site-schema.json",
    "/api/ai-search-data",
  ]

  // Block everything private by default. The AI-friendly public
  // endpoints are re-allowed per-rule via `publicAllow` above
  // (which lists /api/ai-search-data, /llms.txt, /llms-full.txt).
  const privateDisallow = [
    "/admin",
    "/admin/",
    "/admin-login",
    "/Adminpage",
    "/api/",
    "/auth/",
    "/_next/",
    "/partner/",
    "/list-hostel",
    "/booking/",
    // Search engines may crawl /exams/, /sets/ and /course/ information pages.
    // Student records, active attempts and test interfaces remain private.
    "/exam-practice/start/",
    "/exam-practice/test/",
    "/exam-practice/result/",
    "/exam-practice/review/",
    "/exam-practice/attempts",
    "/exam-practice/bookmarks",
    "/exam-practice/progress",
  ]

  return {
    rules: [
      // ---------- Classic search engines ----------
      { userAgent: "*", allow: publicAllow, disallow: privateDisallow },
      { userAgent: "Googlebot", allow: publicAllow, disallow: privateDisallow },
      { userAgent: "Bingbot", allow: publicAllow, disallow: privateDisallow },
      { userAgent: "DuckDuckBot", allow: publicAllow, disallow: privateDisallow },
      { userAgent: "Slurp", allow: publicAllow, disallow: privateDisallow }, // Yahoo

      // ---------- AI assistant crawlers (GEO) ----------
      // OpenAI — ChatGPT search + GPT training
      { userAgent: "GPTBot", allow: publicAllow, disallow: privateDisallow },
      { userAgent: "OAI-SearchBot", allow: publicAllow, disallow: privateDisallow },
      { userAgent: "ChatGPT-User", allow: publicAllow, disallow: privateDisallow },

      // Anthropic — Claude web browsing + training
      { userAgent: "ClaudeBot", allow: publicAllow, disallow: privateDisallow },
      { userAgent: "Claude-Web", allow: publicAllow, disallow: privateDisallow },
      { userAgent: "anthropic-ai", allow: publicAllow, disallow: privateDisallow },

      // Perplexity
      { userAgent: "PerplexityBot", allow: publicAllow, disallow: privateDisallow },
      { userAgent: "Perplexity-User", allow: publicAllow, disallow: privateDisallow },

      // Google AI (Gemini / AI Overviews / AI Mode — the one that already cited us)
      { userAgent: "Google-Extended", allow: publicAllow, disallow: privateDisallow },
      { userAgent: "GoogleOther", allow: publicAllow, disallow: privateDisallow },

      // Apple Intelligence
      { userAgent: "Applebot", allow: publicAllow, disallow: privateDisallow },
      { userAgent: "Applebot-Extended", allow: publicAllow, disallow: privateDisallow },

      // Meta AI (Llama training + Meta AI assistant)
      { userAgent: "Meta-ExternalAgent", allow: publicAllow, disallow: privateDisallow },
      { userAgent: "Meta-ExternalFetcher", allow: publicAllow, disallow: privateDisallow },
      { userAgent: "FacebookBot", allow: publicAllow, disallow: privateDisallow },

      // ByteDance / TikTok AI
      { userAgent: "Bytespider", allow: publicAllow, disallow: privateDisallow },

      // Common Crawl — huge open dataset LLMs train on. Opting in here
      // means newer models arrive already knowing about Tobix.
      { userAgent: "CCBot", allow: publicAllow, disallow: privateDisallow },

      // Cohere, Mistral, AI2, xAI (Grok), Diffbot — emerging / research
      { userAgent: "cohere-ai", allow: publicAllow, disallow: privateDisallow },
      { userAgent: "MistralAI-User", allow: publicAllow, disallow: privateDisallow },
      { userAgent: "AI2Bot", allow: publicAllow, disallow: privateDisallow },
      { userAgent: "Diffbot", allow: publicAllow, disallow: privateDisallow },

      // You.com, Phind, Kagi — newer AI-first search
      { userAgent: "YouBot", allow: publicAllow, disallow: privateDisallow },
      { userAgent: "PhindBot", allow: publicAllow, disallow: privateDisallow },
      { userAgent: "KagiBot", allow: publicAllow, disallow: privateDisallow },
    ],
    sitemap: ["https://tobixfuoye.com.ng/sitemap.xml"],
    host: "https://tobixfuoye.com.ng",
  }
}
