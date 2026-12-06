// Admin gate (redesign v6): the admin is LOCAL-ONLY.
//
// The public deployment must behave as if the admin does not exist: when
// ADMIN_ENABLED is not exactly "true", /admin/*, /api/admin/* and
// /api/auth/login all return 404. Default is SAFE — a missing env var
// means the admin is OFF. Wei runs the admin on his own PC with
// ADMIN_ENABLED=true in .env.local (see LOCAL_ADMIN.md); nothing is set
// on Render, so the public site never exposes it.
//
// Enforced in two layers (defense in depth):
//   1. src/middleware.ts — blocks gated paths before any handler runs.
//   2. The admin layout (src/app/admin/layout.tsx, via notFound()) and
//      every admin/login route handler (via adminGateResponse() below) —
//      so a middleware miss still exposes nothing.
//
// This module is intentionally Edge-safe for middleware: it imports only
// next/server (NextResponse), never next/navigation / next/headers.
// Server components that want the same check call isAdminEnabled() and
// then notFound() themselves (see the admin layout).
import { NextResponse } from "next/server";

// Pure + testable: the flag is on only when it is exactly "true".
// "1", "yes", "TRUE", " true" and anything else are all OFF.
export function isAdminEnabledFrom(value: string | undefined): boolean {
  return value === "true";
}

export function isAdminEnabled(): boolean {
  return isAdminEnabledFrom(process.env.ADMIN_ENABLED);
}

// Every path that belongs to the admin surface. /api/auth/logout and
// /api/auth/init are deliberately NOT here: logout only clears a cookie
// (harmless when the admin is off), and init is already permanently
// closed once an admin exists (see src/app/api/auth/init/route.ts).
export function isAdminPath(pathname: string): boolean {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return true;
  if (pathname === "/api/admin" || pathname.startsWith("/api/admin/")) return true;
  if (pathname === "/api/auth/login") return true;
  return false;
}

// For route handlers: returns a 404 Response when the admin is off,
// null when it is on. Call it FIRST in the handler, before requireAdmin()
// (so a disabled admin answers 404, not 401, and never touches the DB).
export function adminGateResponse(): NextResponse | null {
  if (isAdminEnabled()) return null;
  return NextResponse.json({ error: "Not found." }, { status: 404 });
}
