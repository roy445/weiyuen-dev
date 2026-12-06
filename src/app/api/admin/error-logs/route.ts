import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { adminErrorLogs } from "@/lib/db/schema";
import { requireAdmin } from "@/lib/auth";
import { ERROR_CODE_CATALOG, logAdminError, type ErrorLogDetail } from "@/lib/error-log";
import { z } from "zod";
import { desc, sql } from "drizzle-orm";
import { adminGateResponse } from "@/lib/admin-gate";
export const dynamic = "force-dynamic";

// Admin error logs: the copyable record of admin-area failures
// (Admin → 錯誤記錄）. Admin-only on every method. The client reports its
// own failures here (see src/lib/client-error.ts); server routes log
// directly via logAdminError (src/lib/error-log.ts).
const CODES = Object.keys(ERROR_CODE_CATALOG);
const postSchema = z.object({
  code: z.enum(CODES as [string, ...string[]]),
  // Message is optional: when omitted the server fills the catalog's
  // Chinese text for the code.
  message: z.string().max(1000).optional(),
  // Detail is a small JSON object: route, setting key, HTTP status,
  // origin present/absent. Capped so a runaway client cannot bloat rows.
  detail: z.record(z.unknown()).optional(),
});

// Light rate limit on client reports: ~100/hour per admin (in-memory,
// per process — enough for a single-admin site; a flood just stops
// logging, it never breaks saving).
const reports = new Map<string, { count: number; resetAt: number }>();
function reportRateLimited(adminId: string): boolean {
  const now = Date.now();
  const rec = reports.get(adminId);
  if (rec && now > rec.resetAt) reports.delete(adminId);
  const cur = reports.get(adminId);
  if (cur && cur.count >= 100) return true;
  if (cur) cur.count += 1;
  else reports.set(adminId, { count: 1, resetAt: now + 60 * 60 * 1000 });
  return false;
}

export async function GET() { const gate = adminGateResponse(); if (gate) return gate;
  let admin; try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 }); }
  try {
    const rows = await getDb().select().from(adminErrorLogs).orderBy(desc(adminErrorLogs.createdAt)).limit(200);
    return NextResponse.json({ logs: rows });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not load error logs.", code: "E_DB_500" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) { const gate = adminGateResponse(); if (gate) return gate;
  let admin; try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 }); }
  if (reportRateLimited(admin.id)) return NextResponse.json({ error: "Too many error reports." }, { status: 429 });
  const body = await req.json().catch(() => null);
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input.", code: "E_VALIDATION_400" }, { status: 400 });
  const d = parsed.data;
  const detail: ErrorLogDetail | undefined = d.detail ? (JSON.parse(JSON.stringify(d.detail)) as ErrorLogDetail) : undefined;
  await logAdminError({
    code: d.code,
    message: d.message ?? ERROR_CODE_CATALOG[d.code]?.zh ?? d.code,
    detail,
    adminId: admin.id,
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE() { const gate = adminGateResponse(); if (gate) return gate;
  let admin; try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 }); }
  try {
    await getDb().execute(sql`DELETE FROM "admin_error_logs"`);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not clear error logs.", code: "E_DB_500" }, { status: 500 });
  }
}
