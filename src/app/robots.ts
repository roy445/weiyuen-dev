import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://weiyuen.dev";
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/admin", "/api/auth", "/*/order/"] }], sitemap: `${base}/sitemap.xml` };
}
