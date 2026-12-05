import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { siteSettings } from "@/lib/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { logAdminError } from "@/lib/error-log";
import { invalidatePublicCaches } from "@/lib/public-data";
import { isValidSchedulesJson } from "@/lib/theme";
import { z } from "zod";
import { sql } from "drizzle-orm";
export const dynamic = "force-dynamic";
// Keys the admin may set. Secrets / DB credentials are NEVER readable or writable here.
const ALLOWED_KEYS = ["site_name", "tagline", "contact_email", "github_url", "default_locale", "announcement", "footer_text", "privacy_policy", "display_name", "title", "bio", "bio_en", "philosophy", "philosophy_en", "vision", "hero_text", "hero_text_en", "availability", "seo_title", "seo_description", "og_image", "site_status", "status_message_zh", "status_message_en", "site_theme", "theme_schedules", "promo_enabled", "promo_label_zh", "promo_label_en", "promo_message_zh", "promo_message_en", "promo_theme", "order_link_expiry_days", "order_email_from"];
// site_status is the manual site-status switch (Admin → Settings). Only the four
// known values are accepted; anything else is rejected so a typo can never
// take the public site down. Status messages are capped at 500 chars.
const SITE_STATUSES = ["online", "warming", "maintenance", "offline"] as const;
// site_theme is the manual theme override (Admin → Settings → 網站主題）.
// "" (or null) means "auto by schedule". Only the known themes are
// accepted. theme_schedules is a JSON array of { theme, start, end, enabled }
// (validated strictly by isValidSchedulesJson — every entry must survive
// parsing, so an empty start/end bound is rejected instead of silently
// dropping the row on read). promo_enabled is "1"/"0";
// promo_theme is "" (every theme) or one known theme. Promo messages are
// capped at 300 chars; there is deliberately NO price field anywhere —
// prices must never appear in a promo.
const THEME_IDS = ["cute", "spring-festival", "lantern", "dragon-boat", "mid-autumn", "christmas", "halloween", "premium", "gold", "red", "green"] as const;
const schema = z.object({ key: z.enum(ALLOWED_KEYS as [string, ...string[]]), value: z.string().max(10000).nullable(), valueZh: z.string().max(10000).nullable().optional(), valueEn: z.string().max(10000).nullable().optional() })
  .refine((d) => d.key !== "site_status" || (d.value !== null && (SITE_STATUSES as readonly string[]).includes(d.value)), { message: "Invalid site_status." })
  .refine((d) => !(d.key === "status_message_zh" || d.key === "status_message_en") || d.value === null || d.value.length <= 500, { message: "Status message too long." })
  .refine((d) => d.key !== "site_theme" || d.value === null || d.value === "" || (THEME_IDS as readonly string[]).includes(d.value), { message: "Invalid site_theme." })
  .refine((d) => {
    if (d.key !== "theme_schedules" || d.value === null || d.value === "") return true;
    return isValidSchedulesJson(d.value);
  }, { message: "Invalid theme_schedules." })
  .refine((d) => d.key !== "promo_enabled" || d.value === null || d.value === "0" || d.value === "1", { message: "Invalid promo_enabled." })
  .refine((d) => d.key !== "promo_theme" || d.value === null || d.value === "" || (THEME_IDS as readonly string[]).includes(d.value), { message: "Invalid promo_theme." })
  .refine((d) => !(d.key === "promo_message_zh" || d.key === "promo_message_en" || d.key === "promo_label_zh" || d.key === "promo_label_en") || d.value === null || d.value.length <= 300, { message: "Promo text too long." })
  // Order system: expiry is an integer 1–30 (days); the sender must be a
  // valid email address (or empty). Neither may carry a price — there is
  // no price field anywhere in the order system.
  .refine((d) => {
    if (d.key !== "order_link_expiry_days" || d.value === null || d.value === "") return true;
    const n = Number.parseInt(d.value, 10);
    return Number.isInteger(n) && n >= 1 && n <= 30 && String(n) === d.value.trim();
  }, { message: "Invalid order_link_expiry_days." })
  .refine((d) => {
    if (d.key !== "order_email_from" || d.value === null || d.value === "") return true;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.value.trim()) && d.value.length <= 255;
  }, { message: "Invalid order_email_from." });
const ROUTE = "/api/admin/settings";
export async function GET() {
  let admin; try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 }); }
  try {
    const rows = await getDb().select().from(siteSettings);
    return NextResponse.json({ settings: rows });
  } catch (e) {
    console.error(e);
    await logAdminError({ code: "E_DB_500", detail: { route: ROUTE, status: 500, origin: "present" }, adminId: admin.id });
    return NextResponse.json({ error: "Could not load settings.", code: "E_DB_500" }, { status: 500 });
  }
}
export async function POST(req: NextRequest) {
  let admin; try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 }); }
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    await logAdminError({ code: "E_VALIDATION_400", detail: { route: ROUTE, key: (body as { key?: unknown } | null)?.key as string | undefined, status: 400, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: "Invalid input.", code: "E_VALIDATION_400" }, { status: 400 });
  }
  const d = parsed.data;
  try {
    await getDb().insert(siteSettings).values({ key: d.key, value: d.value, valueZh: d.valueZh ?? null, valueEn: d.valueEn ?? null })
      .onConflictDoUpdate({ target: siteSettings.key, set: { value: d.value, valueZh: d.valueZh ?? null, valueEn: d.valueEn ?? null, updatedAt: sql`now()` } });
  } catch (e) {
    console.error(e);
    await logAdminError({ code: "E_DB_500", detail: { route: ROUTE, key: d.key, status: 500, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: "Could not save setting.", code: "E_DB_500" }, { status: 500 });
  }
  await logActivity(admin.id, "settings_update", "setting", d.key);
  // A saved theme / status / promo shows publicly immediately: drop the
  // 60s in-memory public-data cache and revalidate the public layout.
  invalidatePublicCaches();
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
