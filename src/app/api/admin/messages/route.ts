import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { contactMessages } from "@/lib/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { adminGateResponse } from "@/lib/admin-gate";
export const dynamic = "force-dynamic";
const patchSchema = z.object({ id: z.string().uuid(), status: z.enum(["unread", "read", "in_progress", "done", "archived", "spam"]) });
export async function GET() { const gate = adminGateResponse(); if (gate) return gate;
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized." }, { status: 401 }); }
  const rows = await getDb().select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(200);
  return NextResponse.json({ messages: rows });
}
export async function PATCH(req: NextRequest) { const gate = adminGateResponse(); if (gate) return gate;
  let admin; try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized." }, { status: 401 }); }
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input." }, { status: 400 });
  await getDb().update(contactMessages).set({ status: parsed.data.status }).where(eq(contactMessages.id, parsed.data.id));
  await logActivity(admin.id, "message_status", "message", parsed.data.id, parsed.data.status);
  return NextResponse.json({ ok: true });
}
export async function DELETE(req: NextRequest) { const gate = adminGateResponse(); if (gate) return gate;
  let admin; try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized." }, { status: 401 }); }
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
  await getDb().delete(contactMessages).where(eq(contactMessages.id, id));
  await logActivity(admin.id, "message_delete", "message", id);
  return NextResponse.json({ ok: true });
}
