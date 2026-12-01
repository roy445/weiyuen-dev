"use client";
import { useCallback, useEffect, useState } from "react";
import { adminT } from "@/lib/admin-dict";
import type { Locale } from "@/lib/i18n";
import { copyText } from "@/lib/client-error";
import { errorCodeTone, formatErrorLogLine, formatTaipei, parseErrorDetail, type ErrorLogRow } from "@/lib/error-log-format";

// Admin → 錯誤記錄：copyable list of admin-area failures (newest first).
// Loads on mount from GET /api/admin/error-logs; 重新整理 re-fetches.
// Rows show Taipei time, a code badge coloured by category, the message,
// and the source detail (route + key + HTTP status). Per-row 複製 copies
// one line; 全部複製 copies every row; 清除 deletes all (with confirm).
const TONE_CLASS: Record<string, string> = {
  red: "bg-[#FEE2E2] text-[#991B1B]",
  amber: "bg-[#FEF3C7] text-[#92400E]",
  slate: "bg-[#E2E8F0] text-[#334155]",
};

export default function ErrorLogViewer({ locale }: { locale?: Locale }) {
  const localeValue = locale ?? "zh-TW";
  const t = useCallback((key: string) => adminT(localeValue, key), [localeValue]);
  const [logs, setLogs] = useState<ErrorLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/error-logs");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(t("logs.loadFailed")); return; }
      setLogs(Array.isArray(data.logs) ? data.logs : []);
    } catch {
      setError(t("logs.loadFailed"));
    } finally {
      setLoading(false);
    }
  }, [t]);
  useEffect(() => { load(); }, [load]);
  const copyOne = async (row: ErrorLogRow) => {
    const ok = await copyText(formatErrorLogLine(row));
    setNotice(ok ? t("logs.copied") : t("logs.copyFailed"));
  };
  const copyAll = async () => {
    const ok = await copyText(logs.map((r) => formatErrorLogLine(r)).join("\n"));
    setNotice(ok ? t("logs.copied") : t("logs.copyFailed"));
  };
  const clearAll = async () => {
    if (!window.confirm(t("logs.clearConfirm"))) return;
    const res = await fetch("/api/admin/error-logs", { method: "DELETE" }).catch(() => null);
    if (res && res.ok) { setLogs([]); setNotice(t("logs.cleared")); }
    else setNotice(t("logs.clearFailed"));
  };
  return (
    <div className="card space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-secondary" onClick={load} disabled={loading}>{t("logs.refresh")}</button>
        <button className="btn-secondary" onClick={copyAll} disabled={logs.length === 0}>{t("logs.copyAll")}</button>
        <button className="btn-secondary" onClick={clearAll} disabled={logs.length === 0}>{t("logs.clear")}</button>
        <span className="ml-auto text-xs text-muted">{t("logs.count").replace("{COUNT}", String(logs.length))}</span>
      </div>
      {notice && <p className="text-xs text-muted" role="status">{notice}</p>}
      {loading ? <p className="text-sm text-muted">{t("logs.loading")}</p>
        : error ? <p className="text-sm text-[#C2410C]" role="alert">{error}</p>
        : logs.length === 0 ? <p className="text-sm text-muted">{t("logs.empty")}</p>
        : (
          <ul className="divide-y divide-line">
            {logs.map((row) => {
              const detail = parseErrorDetail(row.detail);
              const source = [
                typeof detail.route === "string" ? detail.route : null,
                typeof detail.key === "string" ? `key=${detail.key}` : null,
                typeof detail.status === "number" ? `HTTP ${detail.status}` : null,
              ].filter(Boolean).join("，");
              return (
                <li key={row.id} className="py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted">{formatTaipei(row.createdAt)}</span>
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold ${TONE_CLASS[errorCodeTone(row.code)] ?? TONE_CLASS.slate}`}>{row.code}</span>
                    <button className="ml-auto text-xs text-accent underline" onClick={() => copyOne(row)}>{t("logs.copy")}</button>
                  </div>
                  <p className="mt-1 text-sm">{row.message}</p>
                  <p className="mt-0.5 text-xs text-muted">{source || t("logs.unknownRoute")}</p>
                </li>
              );
            })}
          </ul>
        )}
    </div>
  );
}
