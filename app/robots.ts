import type { MetadataRoute } from "next"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        // All bots — allow everything public, block admin and API
        userAgent: "*",
        allow: [
          "/",
          "/accommodation",
          "/admission",
          "/jamb-guide",
          "/community",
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
        ],
        disallow: [
          "/admin",
          "/admin/",
          "/admin-login",
          "/Adminpage",
          "/api/",
          "/auth/",
          "/_next/",
          "/partner/",
          "/list-hostel",
        ],
      },
      {
        // Googlebot — crawl everything with no delay
        userAgent: "Googlebot",
        allow: ["/"],
        disallow: ["/admin", "/admin-login", "/Adminpage", "/api/", "/auth/"],
      },
      {
        // Bingbot
        userAgent: "Bingbot",
        allow: ["/"],
        disallow: ["/admin", "/admin-login", "/Adminpage", "/api/", "/auth/"],
      },
    ],
    sitemap: [
      "https://tobixtech.name.ng/sitemap.xml",
    ],
    host: "https://tobixtech.name.ng",
  }
}
