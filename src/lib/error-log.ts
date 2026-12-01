// Admin error logs (2026-12-01): a small, copyable record of what went
// wrong in the admin area — error code, time of occurrence, source detail.
// Server routes log here on catch (see the settings / projects / skills /
// services / orders / media routes); the admin client reports its own
// failures via POST /api/admin/error-logs (see src/lib/client-error.ts).
// Middleware runs on Edge and CANNOT write the DB directly: it returns
// 403 with code E_ORIGIN_403 and the admin client reports that instead.
// Logging must never break the request it records — every write here is
// best-effort (try/catch, errors swallowed).
// Catalog + formatting live in ./error-log-format (client-safe, no DB).
import { getDb } from "./db";
import { adminErrorLogs } from "./db/schema";
import { sql } from "drizzle-orm";
import { ERROR_CODE_CATALOG, MAX_ERROR_LOGS } from "./error-log-format";
import type { ErrorLogDetail } from "./error-log-format";

export { ERROR_CODE_CATALOG, MAX_ERROR_LOGS, isKnownErrorCode, errorCodeTone, formatTaipei, parseErrorDetail, formatErrorLogLine } from "./error-log-format";
export type { ErrorLogDetail, ErrorLogRow } from "./error-log-format";

/** Insert one log row and prune to the newest MAX_ERROR_LOGS rows. Never throws. */
export async function logAdminError(opts: {
  code: string;
  message?: string;
  detail?: ErrorLogDetail;
  adminId?: string | null;
}): Promise<void> {
  try {
    const db = getDb();
    const message = opts.message ?? ERROR_CODE_CATALOG[opts.code]?.zh ?? opts.code;
    await db.insert(adminErrorLogs).values({
      code: opts.code.slice(0, 50),
      message: message.slice(0, 1000),
      detail: opts.detail ? JSON.stringify(opts.detail).slice(0, 5000) : null,
      adminId: opts.adminId ?? null,
    });
    // Keep only the newest 500 rows.
    await db.execute(sql`DELETE FROM "admin_error_logs" WHERE "id" NOT IN (SELECT "id" FROM "admin_error_logs" ORDER BY "created_at" DESC, "id" DESC LIMIT ${MAX_ERROR_LOGS})`);
  } catch {
    /* logging must never break the request */
  }
}
