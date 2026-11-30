import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { siteSettings } from "@/lib/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { z } from "zod";
import { sql } from "drizzle-orm";
export const dynamic = "force-dynamic";
// Keys the admin may set. Secrets / DB credentials are NEVER readable or writable here.
const ALLOWED_KEYS = ["site_name", "tagline", "contact_email", "github_url", "default_locale", "announcement", "footer_text", "privacy_policy", "display_name", "title", "bio", "bio_en", "philosophy", "philosophy_en", "hero_text", "hero_text_en", "availability", "seo_title", "seo_description", "og_image", "site_status", "status_message_zh", "status_message_en"];
// site_status is the manual site-status switch (Admin → Settings). Only the four
// known values are accepted; anything else is rejected so a typo can never
// take the public site down. Status messages are capped at 500 chars.
const SITE_STATUSES = ["online", "warming", "maintenance", "offline"] as const;
const schema = z.object({ key: z.enum(ALLOWED_KEYS as [string, ...string[]]), value: z.string().max(10000).nullable(), valueZh: z.string().max(10000).nullable().optional(), valueEn: z.string().max(10000).nullable().optional() })
  .refine((d) => d.key !== "site_status" || (d.value !== null && (SITE_STATUSES as readonly string[]).includes(d.value)), { message: "Invalid site_status." })
  .refine((d) => !(d.key === "status_message_zh" || d.key === "status_message_en") || d.value === null || d.value.length <= 500, { message: "Status message too long." });
export async function GET() {
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized." }, { status: 401 }); }
  const rows = await getDb().select().from(siteSettings);
  return NextResponse.json({ settings: rows });
}
export async function POST(req: NextRequest) {
  let admin; try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized." }, { status: 401 }); }
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input." }, { status: 400 });
  const d = parsed.data;
  await getDb().insert(siteSettings).values({ key: d.key, value: d.value, valueZh: d.valueZh ?? null, valueEn: d.valueEn ?? null })
    .onConflictDoUpdate({ target: siteSettings.key, set: { value: d.value, valueZh: d.valueZh ?? null, valueEn: d.valueEn ?? null, updatedAt: sql`now()` } });
  await logActivity(admin.id, "settings_update", "setting", d.key);
  return NextResponse.json({ ok: true });
}
