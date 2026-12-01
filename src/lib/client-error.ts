// Client-side error reporting (admin UI only) — client-safe: no
// next/headers imports, so "use client" components can import this freely.
//
// reportClientError(code, detail): POSTs one row to the admin-only
// POST /api/admin/error-logs. Best-effort and non-recursive — it uses a
// raw fetch (never postAdminJson) and swallows every failure, so a broken
// logging endpoint can never break the save it is reporting, and a failed
// report never reports itself.
//
// postAdminJson(url, body, opts): the save wrapper AdminForms uses — on
// !res.ok it reports the failure (E_ORIGIN_403 when the middleware
// blocked it, E_AUTH_401 / E_VALIDATION_400 when the server said so,
// otherwise E_CLIENT_SAVE) and on a fetch throw it reports E_NETWORK.
// The server fills the Chinese message from the code catalog; the client
// only sends the code + detail (route, key, HTTP status, origin).
import type { ErrorLogDetail } from "./error-log-format";

export type ClientErrorCode = "E_ORIGIN_403" | "E_AUTH_401" | "E_VALIDATION_400" | "E_NETWORK" | "E_CLIENT_SAVE";

export async function reportClientError(code: ClientErrorCode, detail?: ErrorLogDetail): Promise<void> {
  try {
    await fetch("/api/admin/error-logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, detail }),
    });
  } catch {
    /* reporting must never break the UI */
  }
}

export type AdminPostResult = {
  ok: boolean;
  status: number;
  /** Parsed JSON body ({} when unparseable). */
  data: Record<string, unknown>;
};

export async function postAdminJson(
  url: string,
  body: unknown,
  opts?: { key?: string },
): Promise<AdminPostResult> {
  const route = url.split("?")[0];
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    await reportClientError("E_NETWORK", { route, key: opts?.key, origin: "present" });
    return { ok: false, status: 0, data: {} };
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const serverCode = typeof data.code === "string" ? data.code : "";
    const code: ClientErrorCode =
      serverCode === "E_ORIGIN_403" ? "E_ORIGIN_403"
      : serverCode === "E_AUTH_401" ? "E_AUTH_401"
      : serverCode === "E_VALIDATION_400" ? "E_VALIDATION_400"
      : "E_CLIENT_SAVE";
    await reportClientError(code, { route, key: opts?.key, status: res.status, origin: "present" });
  }
  return { ok: res.ok, status: res.status, data };
}

/** Copy text: navigator.clipboard first, textarea fallback for older browsers. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      return true;
    } catch {
      return false;
    }
  }
}
