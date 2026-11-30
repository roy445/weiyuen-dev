import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { admins } from "@/lib/db/schema";
import { hashPassword, logActivity } from "@/lib/auth";
import { z } from "zod";
// One-time admin creation. Permanently disabled once any admin exists.
// Requires ADMIN_SETUP_TOKEN from env — there is NO default password.
export const dynamic = "force-dynamic";
const schema = z.object({ token: z.string().min(1), email: z.string().email(), password: z.string().min(12).max(200) });
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid input." }, { status: 400 });
    const expected = process.env.ADMIN_SETUP_TOKEN;
    if (!expected || parsed.data.token !== expected) return NextResponse.json({ error: "Setup is disabled." }, { status: 403 });
    const db = getDb();
    const existing = await db.select({ id: admins.id }).from(admins).limit(1);
    if (existing.length > 0) return NextResponse.json({ error: "An admin already exists. Setup is permanently closed." }, { status: 403 });
    const [admin] = await db.insert(admins).values({ email: parsed.data.email.toLowerCase(), passwordHash: await hashPassword(parsed.data.password) }).returning({ id: admins.id });
    await logActivity(admin.id, "admin_created");
    return NextResponse.json({ ok: true });
  } catch (e) { console.error("init error", e); return NextResponse.json({ error: "Setup failed." }, { status: 500 }); }
}
