import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { getCurrentAdmin } from "@/lib/auth";
import LogoutButton from "@/components/LogoutButton";
import { getAdminLocale, adminT } from "@/lib/admin-i18n";
export const dynamic = "force-dynamic";
// Admin nav, grouped by what the admin does (2026-12-01: easier to use).
// Order is shared by the desktop sidebar and the mobile header.
const NAV_SECTIONS = [
  { group: null, links: [{ href: "/admin", key: "nav.dashboard" }] },
  {
    group: "nav.groupContent",
    links: [
      { href: "/admin/projects", key: "nav.projects" },
      { href: "/admin/ai-import", key: "nav.aiImport" },
      { href: "/admin/about", key: "nav.about" },
      { href: "/admin/skills", key: "nav.skills" },
      { href: "/admin/services", key: "nav.services" },
    ],
  },
  {
    group: "nav.groupContact",
    links: [
      { href: "/admin/messages", key: "nav.messages" },
      { href: "/admin/orders", key: "nav.orders" },
    ],
  },
  {
    group: "nav.groupSite",
    links: [
      { href: "/admin/media", key: "nav.media" },
      { href: "/admin/analytics", key: "nav.analytics" },
      { href: "/admin/seo", key: "nav.seo" },
      { href: "/admin/settings", key: "nav.settings" },
      { href: "/admin/logs", key: "nav.logs" },
      { href: "/admin/security", key: "nav.security" },
    ],
  },
];
function isActive(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(href + "/");
}
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Redesign v7: the admin is back on the public site behind the hidden
  // login URL (see src/lib/admin-access.ts). There is no login page under
  // /admin anymore, so unauthenticated access must 404 — NEVER redirect
  // to a login URL, a Location header would leak the secret path.
  const admin = await getCurrentAdmin();
  if (!admin) notFound();
  const pathname = headers().get("x-pathname") ?? "";
  // TOTP 2FA (redesign v7): enrolment is forced — an admin without TOTP
  // is sent to the setup page from every other admin page. The setup
  // page itself is exempt, or the redirect would loop. This is an
  // in-admin redirect (never a redirect to a login URL), so it leaks
  // nothing.
  if (!admin.totpEnabled && pathname !== "/admin/totp-setup") redirect("/admin/totp-setup");
  const locale = getAdminLocale();
  const t = (key: string) => adminT(locale, key);
  const sections = NAV_SECTIONS.map((s) => ({
    groupLabel: s.group ? t(s.group) : null,
    links: s.links.map((n) => ({ href: n.href, label: t(n.key), active: isActive(pathname, n.href) })),
  }));
  return (
    <div className="flex min-h-screen bg-paper">
      <aside className="hidden w-60 shrink-0 border-r border-line bg-card p-4 md:block">
        <Link href="/admin" className="block px-2 py-2 font-bold">En<span className="text-accent">.DEV</span> <span className="text-xs font-normal text-muted">後台</span></Link>
        <nav className="mt-4 flex flex-col gap-4" aria-label="管理後台">
          {sections.map((s, i) => (
            <div key={i}>
              {s.groupLabel ? <p className="px-2 pb-1 text-xs font-semibold text-muted">{s.groupLabel}</p> : null}
              <div className="flex flex-col gap-0.5">
                {s.links.map((n) => (
                  <Link key={n.href} href={n.href} aria-current={n.active ? "page" : undefined} className={n.active ? "rounded-full bg-sunny-soft px-2 py-2 text-sm font-bold text-ink" : "rounded-full px-2 py-2 text-sm text-muted hover:bg-sunny-soft hover:text-ink"}>{n.label}</Link>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="mt-6 border-t border-line px-2 pt-4 text-xs text-muted">
          <p className="truncate">{admin.email}</p><LogoutButton locale={locale} />
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="border-b border-line bg-card px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-3" aria-label="管理後台">
            {sections.map((s, i) => (
              <div key={i}>
                {s.groupLabel ? <p className="pb-1 text-xs font-semibold text-muted">{s.groupLabel}</p> : null}
                <div className="flex flex-wrap items-center gap-2">
                  {s.links.map((n) => (
                    <Link key={n.href} href={n.href} aria-current={n.active ? "page" : undefined} className={n.active ? "inline-flex min-h-11 items-center rounded-full bg-sunny-soft px-3 py-2 text-xs font-bold text-ink" : "inline-flex min-h-11 items-center rounded-full border border-line px-3 py-2 text-xs"}>{n.label}</Link>
                  ))}
                </div>
              </div>
            ))}
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
