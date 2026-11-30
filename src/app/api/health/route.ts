// GET /api/health — Render health check (see render.yaml).
// Deliberately does NOT touch the database: Render must be able to tell
// the process is alive even while Supabase is cold or paused.
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ ok: true, service: "weiyuen-dev" });
}
