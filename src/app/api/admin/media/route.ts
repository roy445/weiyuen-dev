import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { mediaAssets } from "@/lib/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { getStorage, validateImageFile, safeFilename, MAX_UPLOAD_BYTES } from "@/lib/storage";
import { logAdminError } from "@/lib/error-log";
import { eq, desc } from "drizzle-orm";
import { adminGateResponse } from "@/lib/admin-gate";
export const dynamic = "force-dynamic";
const ROUTE = "/api/admin/media";
export async function GET() { const gate = adminGateResponse(); if (gate) return gate;
  try { await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 }); }
  const rows = await getDb().select().from(mediaAssets).orderBy(desc(mediaAssets.createdAt)).limit(200);
  return NextResponse.json({ assets: rows });
}
export async function POST(req: NextRequest) { const gate = adminGateResponse(); if (gate) return gate;
  let admin; try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 }); }
  // Reject oversized bodies BEFORE parsing them into memory (P-09): the
  // 5 MB file check inside validateImageFile only runs after the whole body
  // has been read, so a huge upload could exhaust memory first.
  const contentLength = Number(req.headers.get("content-length") ?? 0);
  if (contentLength > MAX_UPLOAD_BYTES + 1024 * 1024) {
    await logAdminError({ code: "E_VALIDATION_400", detail: { route: ROUTE, status: 413, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: "File too large (max 5 MB).", code: "E_VALIDATION_400" }, { status: 413 });
  }
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || !(file instanceof File)) {
    await logAdminError({ code: "E_VALIDATION_400", detail: { route: ROUTE, status: 400, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: "No file uploaded.", code: "E_VALIDATION_400" }, { status: 400 });
  }
  const buf = Buffer.from(await file.arrayBuffer());
  const err = validateImageFile(buf, file.type);
  if (err) {
    await logAdminError({ code: "E_VALIDATION_400", detail: { route: ROUTE, status: 400, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: err, code: "E_VALIDATION_400" }, { status: 400 });
  }
  const filename = safeFilename(file.type);
  try {
    const url = await getStorage().save(buf, filename, file.type);
    const [row] = await getDb().insert(mediaAssets).values({ filename, originalName: file.name.slice(0, 255), mimeType: file.type, sizeBytes: buf.length, url, storageDriver: process.env.STORAGE_DRIVER ?? "local" }).returning();
    await logActivity(admin.id, "media_upload", "media", row.id, filename);
    return NextResponse.json({ ok: true, asset: row }, { status: 201 });
  } catch (e) {
    console.error(e);
    await logAdminError({ code: "E_DB_500", detail: { route: ROUTE, status: 500, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: "Upload failed. Check storage configuration (see DEPLOY.md).", code: "E_DB_500" }, { status: 500 });
  }
}
export async function DELETE(req: NextRequest) { const gate = adminGateResponse(); if (gate) return gate;
  let admin; try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 }); }
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id.", code: "E_VALIDATION_400" }, { status: 400 });
  try {
    const [row] = await getDb().select().from(mediaAssets).where(eq(mediaAssets.id, id)).limit(1);
    if (row) { await getStorage().delete(row.url).catch(() => {}); await getDb().delete(mediaAssets).where(eq(mediaAssets.id, id)); }
    await logActivity(admin.id, "media_delete", "media", id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    await logAdminError({ code: "E_DB_500", detail: { route: ROUTE, status: 500, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: "Could not delete media.", code: "E_DB_500" }, { status: 500 });
  }
}
