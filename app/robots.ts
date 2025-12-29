import type { MetadataRoute } from "next"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/about", "/skills", "/projects", "/courses", "/blog", "/tobix-ai", "/contact"],
        disallow: ["/admin-login", "/Adminpage", "/api/"],
      },
      {
        userAgent: "Googlebot",
        allow: ["/"],
        crawlDelay: 0,
      },
    ],
    sitemap: "https://tobixtech.name.ng/sitemap.xml",
  }
}
