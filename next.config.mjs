/** @type {import('next').NextConfig} */
// Remote image hosts for next/image optimization. Default: none (plus localhost
// for dev). Set NEXT_IMAGE_HOSTS to a comma-separated list, e.g. the host of
// S3_PUBLIC_BASE_URL (R2 public domain) — never use a "**" wildcard: it turns
// the image optimizer into an open fetch proxy. See SECURITY.md P-04.
const imageHosts = (process.env.NEXT_IMAGE_HOSTS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const nextConfig = {
  reactStrictMode: true,
  // Do not advertise the framework version (P-11).
  poweredByHeader: false,
  experimental: { serverComponentsExternalPackages: ["@node-rs/argon2", "pg"] },
  images: {
    remotePatterns: [
      { protocol: "http", hostname: "localhost" },
      ...imageHosts.map((hostname) => ({ protocol: "https", hostname })),
    ],
  },
  async headers() {
    return [
      {
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          // HSTS: only meaningful over HTTPS (Render serves HTTPS by default).
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // CSP: Next.js needs 'unsafe-inline' for its own inline scripts/styles.
          // No visitor input is ever rendered as HTML (see SECURITY.md P-05),
          // so inline HTML injection has no execution path even if stored.
          // Google Fonts (redesign v2 display type: Fredoka / Noto Sans TC /
          // Nunito / JetBrains Mono / Caveat) needs its stylesheet + font
          // hosts allow-listed — without them the fonts are blocked and the
          // site falls back to system fonts (found by the 2026-12-06
          // real-browser verification: CSP console errors on every page).
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https:; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'" },
        ],
      },
    ];
  },
};
export default nextConfig;
