import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getAdminLoginPath, isSecretLoginPath } from "@/lib/admin-access";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

// Hidden login page (redesign v7) — INTERNAL route only.
//
// The public URL is /<ADMIN_LOGIN_PATH>; the middleware rewrites that
// URL to this page (the browser URL stays the secret path) and returns
// 404 for direct requests to /login. This page re-checks the original
// request path, which the middleware exposes via the x-pathname header:
// only a request that arrived at the secret URL renders the form, and
// when ADMIN_LOGIN_PATH is unset no login page exists anywhere.
//
// Why a server component (not "use client" like the old page): the
// secret must be compared on the server. A client component cannot read
// a non-NEXT_PUBLIC_ env var, and embedding the secret in the client
// bundle would leak it. The interactive form itself is the client
// component below (LoginForm).
export default function HiddenLoginPage() {
  const configured = getAdminLoginPath();
  const requested = headers().get("x-pathname") ?? "";
  if (!configured || !isSecretLoginPath(requested, configured)) notFound();
  return <LoginForm loginPath={configured} />;
}
