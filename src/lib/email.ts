// Order emails — Gmail SMTP via nodemailer.
//
// Env: SMTP_HOST (default smtp.gmail.com) + SMTP_PORT (default 587, STARTTLS)
// + SMTP_USER (Gmail address) + SMTP_PASS (Gmail app password — a normal
// Gmail password does NOT work; enable Google 2-Step Verification, then
// create an app password) + ORDER_EMAIL_FROM (sender address; defaults to
// SMTP_USER). The admin may also set a sender in Settings → order_email_from;
// the API routes pass that in as `from` when the env var is empty. When SMTP
// is not configured, sending is skipped gracefully: sendOrderEmail returns
// { ok: false, reason: "provider_unset" } and NEVER throws, so the order flow
// (invite creation, client submit, admin updates) always works — the admin
// inbox notification still happens and the UI reports the email as not sent.
// No credential is ever logged, stored, or returned to the client.
//
// All user-supplied text is HTML-escaped before it enters an HTML body
// (see escapeHtml in validation.ts); the plain-text body is raw text.
// Templates are bilingual (zh-TW / en), dark-premium branding (orange
// header, no mascot since the 2026-12-06 redesign), and contain NO price
// or amount anywhere, by design.

import nodemailer from "nodemailer";
import { escapeHtml } from "./validation";
import { t, ORDER_TERM_KEYS, type Locale } from "./i18n";

export type EmailResult = { ok: boolean; reason?: string };

type SmtpConfig = { host: string; port: number; user: string; pass: string };

function smtpConfig(): SmtpConfig | null {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) return null;
  const port = Number(process.env.SMTP_PORT ?? "587") || 587;
  const host = (process.env.SMTP_HOST ?? "smtp.gmail.com").trim() || "smtp.gmail.com";
  return { host, port, user, pass };
}

export function emailConfigured(from?: string | null): boolean {
  return Boolean(smtpConfig()) && Boolean(resolveFrom(from));
}

function resolveFrom(from?: string | null): string | null {
  return from ?? process.env.ORDER_EMAIL_FROM ?? process.env.SMTP_USER ?? null;
}

export async function sendOrderEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
  from?: string | null;
}): Promise<EmailResult> {
  const cfg = smtpConfig();
  const from = resolveFrom(opts.from);
  if (!cfg || !from) return { ok: false, reason: "provider_unset" };
  try {
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      // Port 465 = implicit TLS; 587 (default) = STARTTLS.
      secure: cfg.port === 465,
      auth: { user: cfg.user, pass: cfg.pass },
    });
    await transporter.sendMail({ from, to: opts.to, subject: opts.subject, html: opts.html, text: opts.text });
    return { ok: true };
  } catch (e) {
    // Log only the message (truncated) — never the credentials.
    console.error("smtp error", e instanceof Error ? e.message.slice(0, 200) : "unknown");
    return { ok: false, reason: "provider_error" };
  }
}

// --- Branded template shell (dark premium, amber-gold header, no mascot) ---
// Recolor v6: the email shell keeps its light cream body, but the header /
// button use the muted amber-gold #D9A441 (dark #1A1206 text on it:
// contrast ~8.4:1, WCAG AA) and the border a matching light gold tint.
function shell(locale: Locale, title: string, bodyHtml: string): string {
  return `<!doctype html><html><body style="margin:0;padding:0;background:#FFF8EC;font-family:'Inter','Noto Sans TC',system-ui,sans-serif;color:#473218;">
<div style="max-width:560px;margin:0 auto;padding:24px 16px;">
<div style="background:#D9A441;border-radius:24px 24px 0 0;padding:20px 24px;text-align:center;">
<div style="font-size:28px;font-weight:800;color:#1A1206;">En.DEV</div>
<div style="margin-top:4px;font-size:14px;color:#1A1206;">Wei · ${locale === "zh-TW" ? "把想法做成真正的產品" : "Building Ideas Into Real Products."}</div>
</div>
<div style="background:#ffffff;border:2px solid #E3C98F;border-top:none;border-radius:0 0 24px 24px;padding:24px;">
<h1 style="margin:0 0 12px;font-size:20px;font-family:'Archivo','Noto Sans TC',sans-serif;">${escapeHtml(title)}</h1>
${bodyHtml}
</div>
<p style="margin:16px 4px 0;font-size:12px;color:#9A7A52;text-align:center;">En.DEV · ${locale === "zh-TW" ? "學生獨立開發者" : "Student Independent Developer"}</p>
</div></body></html>`;
}

function para(text: string): string {
  return `<p style="margin:0 0 12px;line-height:1.7;font-size:15px;">${escapeHtml(text)}</p>`;
}

function button(locale: Locale, url: string, label: string): string {
  return `<p style="margin:20px 0;text-align:center;"><a href="${escapeHtml(url)}" style="display:inline-block;background:#D9A441;color:#1A1206;font-weight:800;font-size:15px;text-decoration:none;padding:12px 28px;border-radius:999px;">${escapeHtml(label)}</a></p>
<p style="margin:0 0 12px;line-height:1.6;font-size:13px;color:#8A7A68;">${locale === "zh-TW" ? "如果按鈕無法點擊，請複製以下連結到瀏覽器開啟：" : "If the button does not work, copy this link into your browser:"}<br><span style="word-break:break-all;">${escapeHtml(url)}</span></p>`;
}

export function orderUrlFor(siteUrl: string, locale: string, token: string): string {
  const base = (siteUrl || "https://weiyuen.dev").replace(/\/+$/, "");
  return `${base}/${locale}/order/${token}`;
}

// --- Order terms (the 5 final conditions) for emails ---
// Full terms, in the invite email footer — short enough to stay readable.
// Shared wording with the order page via ORDER_TERM_KEYS (single source).
export function orderTermsHtml(locale: Locale): string {
  const items = ORDER_TERM_KEYS.map(
    (k) => `<li style="margin:0 0 6px;line-height:1.7;font-size:14px;">${escapeHtml(t(locale, k))}</li>`,
  ).join("");
  return `<h2 style="margin:20px 0 8px;font-size:16px;">${escapeHtml(t(locale, "orderTermsTitle"))}</h2><ol style="margin:0;padding-left:20px;">${items}</ol>`;
}

export function orderTermsText(locale: Locale): string {
  const lines = ORDER_TERM_KEYS.map((k, i) => `${i + 1}. ${t(locale, k)}`);
  return `\n${t(locale, "orderTermsTitle")}:\n${lines.join("\n")}`;
}

// --- 1. Invitation (Wei → client) ---
export async function sendInviteEmail(opts: {
  to: string; clientName: string; locale: Locale; orderUrl: string; expiresAt: Date; from?: string | null;
}): Promise<EmailResult> {
  const { to, clientName, locale, orderUrl, expiresAt } = opts;
  const zh = locale === "zh-TW";
  const dateStr = expiresAt.toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });
  const subject = zh
    ? `【En.DEV】你的合作訂單連結 — 請填寫專案需求`
    : `[En.DEV] Your order link — please fill in your project details`;
  const body =
    para(zh ? `你好，${clientName}：` : `Hi ${clientName},`) +
    para(zh
      ? "謝謝你聯絡我！請點下面的連結，填寫這次合作的專案需求（專案類型、內容、需求、參考連結、希望完成日期等）。填寫完成並確認送出後，我會再回覆你開始日期與預計完成日期。"
      : "Thank you for reaching out! Please use the link below to fill in the details for this project (project type, description, requirements, reference links, and your desired completion date). After you review and submit, I will reply with a start date and an estimated completion date.") +
    button(locale, orderUrl, zh ? "填寫訂單需求" : "Fill in your order") +
    para(zh ? `這個連結會在 ${dateStr} 到期，到期後請再聯絡我索取新的連結。` : `This link expires on ${dateStr}. After that, please contact me for a new one.`) +
    orderTermsHtml(locale) +
    para(zh ? "如果你沒有向我提出合作需求，請忽略這封信。" : "If you did not ask to work with me, please ignore this email.");
  return sendOrderEmail({
    to, subject, from: opts.from,
    html: shell(locale, zh ? "合作訂單邀請" : "Order Invitation", body),
    text: `${subject}\n\n${zh ? `你好，${clientName}：` : `Hi ${clientName},`}\n${zh ? "請點下面的連結填寫這次合作的專案需求：" : "Please use the link below to fill in the details for this project:"}\n${orderUrl}\n${zh ? `連結到期日：${dateStr}` : `Link expires: ${dateStr}`}${orderTermsText(locale)}`,
  });
}

// --- 2. Client submitted (system → Wei) ---
export async function sendSubmittedNoticeEmail(opts: {
  to: string; clientName: string; clientEmail: string; locale: Locale; orderUrl: string; projectTitle?: string | null; from?: string | null;
}): Promise<EmailResult> {
  const { to, clientName, clientEmail, locale, orderUrl, projectTitle } = opts;
  const zh = locale === "zh-TW";
  const subject = zh
    ? `【En.DEV】${clientName} 已送出合作訂單`
    : `[En.DEV] ${clientName} submitted an order`;
  const body =
    para(zh ? `${clientName}（${clientEmail}）已填寫並送出合作訂單，訂單已鎖定為唯讀。` : `${clientName} (${clientEmail}) has filled in and submitted an order. The order is now locked read-only.`) +
    (projectTitle ? para(zh ? `專案：${projectTitle}` : `Project: ${projectTitle}`) : "") +
    para(zh ? "請到管理後台 → 訂單查看完整內容，並填寫開始日期與預計完成日期，客戶會收到通知信。" : "Please open Admin → Orders to read the full order and fill in the start date and estimated completion date — the client will be notified by email.") +
    button(locale, orderUrl, zh ? "查看訂單" : "View order");
  // The notice goes to Wei; the order page link here is the admin detail
  // page, so the admin URL is passed in as orderUrl by the caller.
  return sendOrderEmail({
    to, subject, from: opts.from,
    html: shell(locale, zh ? "收到新的合作訂單" : "New order submitted", body),
    text: `${subject}\n\n${zh ? `${clientName}（${clientEmail}）已送出合作訂單。` : `${clientName} (${clientEmail}) has submitted an order.`}\n${orderUrl}`,
  });
}

// --- 3. Wei updates / questions (Wei → client) ---
// The client already holds their order link from the invite email (it stays
// valid for viewing after submit). This update email therefore links to the
// contact page for questions — the raw order token is never stored, so no
// update email can rebuild the order link.
export async function sendClientUpdateEmail(opts: {
  to: string; clientName: string; locale: Locale; orderUrl: string; subject: string; message: string;
  startDate?: string | null; estimatedDate?: string | null; statusLabel?: string | null; from?: string | null;
}): Promise<EmailResult> {
  const { to, clientName, locale, orderUrl, subject, message, startDate, estimatedDate, statusLabel } = opts;
  const zh = locale === "zh-TW";
  const body =
    para(zh ? `你好，${clientName}：` : `Hi ${clientName},`) +
    para(message) +
    (startDate || estimatedDate || statusLabel
      ? `<p style="margin:0 0 12px;line-height:1.7;font-size:15px;">${[
          startDate ? (zh ? `開始日期：${escapeHtml(startDate)}` : `Start date: ${escapeHtml(startDate)}`) : "",
          estimatedDate ? (zh ? `預計完成日期：${escapeHtml(estimatedDate)}` : `Estimated completion date: ${escapeHtml(estimatedDate)}`) : "",
          statusLabel ? (zh ? `訂單狀態：${escapeHtml(statusLabel)}` : `Order status: ${escapeHtml(statusLabel)}`) : "",
        ].filter(Boolean).join("<br>")}</p>`
      : "") +
    para(zh ? "你可以用原本的訂單連結查看訂單內容。" : "You can view your order with the order link from your invitation email.") +
    button(locale, orderUrl, zh ? "聯絡我" : "Contact me") +
    para(zh ? "如有問題，請直接回覆這封信。" : "If you have any questions, just reply to this email.");
  return sendOrderEmail({
    to, subject, from: opts.from,
    html: shell(locale, subject, body),
    text: `${subject}\n\n${zh ? `你好，${clientName}：` : `Hi ${clientName},`}\n${message}\n${startDate ? (zh ? `開始日期：${startDate}` : `Start date: ${startDate}`) + "\n" : ""}${estimatedDate ? (zh ? `預計完成日期：${estimatedDate}` : `Estimated completion date: ${estimatedDate}`) + "\n" : ""}${orderUrl}`,
  });
}
