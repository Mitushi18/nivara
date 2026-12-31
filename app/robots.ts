
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/dashboard/",
        "/ai-assistant/",
        "/reset-password/",
      ],
    },
    sitemap: "https://nivaratracker.in/sitemap.xml",
  };
}
