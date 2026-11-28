import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/app", "/lab", "/admin", "/e/", "/api/", "/doctor/view"] },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
