import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getCurrentAdmin } from "@/lib/auth";
import LogoutButton from "@/components/LogoutButton";
import AdminLocaleToggle from "@/components/admin/AdminLocaleToggle";
import { getAdminLocale, adminT } from "@/lib/admin-i18n";
export const dynamic = "force-dynamic";
const NAV_KEYS = [
  { href: "/admin", key: "nav.dashboard" },
  { href: "/admin/projects", key: "nav.projects" },
  { href: "/admin/ai-import", key: "nav.aiImport" },
  { href: "/admin/about", key: "nav.about" },
  { href: "/admin/skills", key: "nav.skills" },
  { href: "/admin/services", key: "nav.services" },
  { href: "/admin/messages", key: "nav.messages" },
  { href: "/admin/orders", key: "nav.orders" },
  { href: "/admin/media", key: "nav.media" },
  { href: "/admin/analytics", key: "nav.analytics" },
  { href: "/admin/seo", key: "nav.seo" },
  { href: "/admin/settings", key: "nav.settings" },
  { href: "/admin/security", key: "nav.security" },
];
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = headers().get("x-pathname") ?? "";
  if (pathname === "/admin/login") return <>{children}</>;
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  const locale = getAdminLocale();
  const nav = NAV_KEYS.map((n) => ({ href: n.href, label: adminT(locale, n.key) }));
  return (
    <div className="flex min-h-screen bg-paper">
      <aside className="hidden w-60 shrink-0 border-r border-line bg-card p-4 md:block">
        <Link href="/admin" className="block px-2 py-2 font-bold">WEIYUEN<span className="text-accent">.DEV</span> <span className="text-xs font-normal text-muted">Admin</span></Link>
        <nav className="mt-4 flex flex-col gap-0.5" aria-label="Admin">
          {nav.map((n) => (<Link key={n.href} href={n.href} className="rounded-full px-2 py-2 text-sm text-muted hover:bg-sunny-soft hover:text-ink">{n.label}</Link>))}
        </nav>
        <div className="mt-6 border-t border-line px-2 pt-4 text-xs text-muted">
          <AdminLocaleToggle locale={locale} />
          <p className="mt-3 truncate">{admin.email}</p><LogoutButton locale={locale} />
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="border-b border-line bg-card px-4 py-3 md:hidden">
          <div className="flex flex-wrap items-center gap-2">
            {nav.map((n) => (<Link key={n.href} href={n.href} className="rounded-full border border-line px-2.5 py-2 text-xs">{n.label}</Link>))}
            <AdminLocaleToggle locale={locale} />
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
