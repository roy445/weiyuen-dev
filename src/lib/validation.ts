import { z } from "zod";
export const contactSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255),
  type: z.enum(["website", "ai", "uiux", "bugfix", "feature", "collaboration", "other"]),
  projectName: z.string().trim().max(200).optional().or(z.literal("")),
  budget: z.string().trim().max(100).optional().or(z.literal("")),
  timeline: z.string().trim().max(100).optional().or(z.literal("")),
  details: z.string().trim().min(10).max(5000),
  consent: z.literal(true, { errorMap: () => ({ message: "Privacy consent is required." }) }),
  honeypot: z.string().max(0).optional().or(z.literal("")),
});
const longText = z.string().max(20000).optional().or(z.literal(""));
// Per-project demo-link status (see schema.ts): the demo site of each project
// lives on a free tier and may be cold / waking / offline. Values are
// validated strictly — anything else is rejected with 400 by the API.
export const DEMO_STATUSES = ["online", "cooling", "waking", "offline"] as const;
export type DemoStatus = (typeof DEMO_STATUSES)[number];
export const demoStatusSchema = z.enum(DEMO_STATUSES);
export const projectSchema = z.object({
  slug: z.string().trim().min(1).max(200).regex(/^[a-z0-9-]+$/),
  status: z.enum(["draft", "published", "in_development", "paused", "archived"]),
  categorySlug: z.string().max(100).optional().or(z.literal("")),
  featured: z.boolean().optional(), showOnHome: z.boolean().optional(),
  isPublicWhenInDevelopment: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(100000).optional(),
  coverImageUrl: z.string().url().optional().or(z.literal("")),
  demoUrl: z.string().url().optional().or(z.literal("")),
  demoStatus: demoStatusSchema.optional(),
  demoStatusMessageZh: z.string().max(500).optional().or(z.literal("")),
  demoStatusMessageEn: z.string().max(500).optional().or(z.literal("")),
  githubUrl: z.string().url().optional().or(z.literal("")),
  videoUrl: z.string().url().optional().or(z.literal("")),
  techStack: z.array(z.string().max(100)).max(50).optional(),
  tags: z.array(z.string().max(100)).max(50).optional(),
  images: z.array(z.object({ url: z.string().url(), altText: z.string().max(255).optional().or(z.literal("")) })).max(20).optional(),
  seoTitle: z.string().max(200).optional().or(z.literal("")),
  seoDescription: z.string().max(2000).optional().or(z.literal("")),
  titleZh: z.string().trim().min(1).max(200), titleEn: z.string().trim().max(200).optional().or(z.literal("")),
  subtitleZh: z.string().max(500).optional().or(z.literal("")),
  subtitleEn: z.string().max(500).optional().or(z.literal("")),
  summaryZh: z.string().max(2000).optional(), summaryEn: z.string().max(2000).optional(),
  backgroundZh: longText, backgroundEn: longText,
  problemZh: longText, problemEn: longText,
  purposeZh: longText, purposeEn: longText,
  featuresZh: longText, featuresEn: longText,
  myRoleZh: longText, myRoleEn: longText,
  processZh: longText, processEn: longText,
  outcomeZh: longText, outcomeEn: longText,
});
// Update: same fields as create, but everything except `id` is optional.
// The status the admin submits is used verbatim — editing a Draft keeps it a
// Draft unless the admin deliberately changes the status field (never
// auto-published by an edit).
export const projectUpdateSchema = projectSchema.partial().extend({
  id: z.string().uuid(),
  slug: z.string().trim().min(1).max(200).regex(/^[a-z0-9-]+$/).optional(),
  titleZh: z.string().trim().min(1).max(200).optional(),
});
export const skillSchema = z.object({ name: z.string().min(1).max(100), nameEn: z.string().max(100).optional().or(z.literal("")), categorySlug: z.string().max(100).optional(), level: z.enum(["using", "learning", "used_in_project", "planned"]), descriptionZh: z.string().max(1000).optional(), descriptionEn: z.string().max(1000).optional(), isPublic: z.boolean().optional() });
export const aiImportSchema = z.object({
  owner: z.string().trim().min(1).max(100).regex(/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/, { message: "Invalid GitHub owner." }),
  repo: z.string().trim().min(1).max(200).regex(/^[A-Za-z0-9._-]+$/, { message: "Invalid repository name." }),
});
export const serviceSchema = z.object({ slug: z.string().regex(/^[a-z0-9-]+$/), titleZh: z.string().min(1).max(200), titleEn: z.string().min(1).max(200), descriptionZh: z.string().max(2000).optional(), descriptionEn: z.string().max(2000).optional(), isPublic: z.boolean().optional() });
export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(8).max(200) });

// --- Order / commission system (phase 2) ---
// Public client form: detailed enough to avoid later disputes. There is
// deliberately NO price/amount field anywhere — payment is only after
// delivery and never appears in a form or email.
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Invalid date." }).refine((v) => {
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}, { message: "Invalid date." });
const optionalDate = dateString.optional().or(z.literal(""));
export const orderFormSchema = z.object({
  clientName: z.string().trim().min(1).max(100),
  clientEmail: z.string().trim().email().max(255),
  projectType: z.enum(["website", "ai", "other"]),
  projectTitle: z.string().trim().max(200).optional().or(z.literal("")),
  description: z.string().trim().min(10).max(5000),
  requirements: z.string().trim().max(5000).optional().or(z.literal("")),
  referenceLinks: z.string().trim().max(2000).optional().or(z.literal("")).refine((v) => {
    if (!v) return true;
    return v.split("\n").map((l) => l.trim()).filter(Boolean).every((l) => /^https?:\/\/\S+$/.test(l));
  }, { message: "Reference links must be http(s) URLs, one per line." }),
  desiredDate: optionalDate,
  consent: z.literal(true, { errorMap: () => ({ message: "Privacy consent is required." }) }),
  honeypot: z.string().max(0).optional().or(z.literal("")),
});
// Admin creates an invite: the raw token is returned ONCE in the response
// (and sent by email); only its hash is stored.
export const orderCreateSchema = z.object({
  clientName: z.string().trim().min(1).max(100),
  clientEmail: z.string().trim().email().max(255),
  locale: z.enum(["zh-TW", "en"]).optional(),
  projectType: z.enum(["website", "ai", "other"]).optional(),
  expiryDays: z.number().int().min(1).max(30).optional(),
  contactMessageId: z.string().uuid().optional().or(z.literal("")),
  sendInvite: z.boolean().optional(),
});
// Admin updates an order: ONLY dates, status and internal notes. The
// client-submitted fields are locked server-side once submitted — they are
// not in this schema at all, so no request can change them.
export const orderUpdateSchema = z.object({
  id: z.string().uuid(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional().or(z.literal("")),
  estimatedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional().or(z.literal("")),
  status: z.enum(["invited", "submitted", "in_progress", "delivered", "completed"]).optional(),
  internalNotes: z.string().max(5000).optional().or(z.literal("")),
});
// Admin emails the client from the order page (questions / updates).
export const orderEmailSchema = z.object({
  id: z.string().uuid(),
  subject: z.string().trim().min(1).max(200),
  message: z.string().trim().min(1).max(5000),
  includeDates: z.boolean().optional(),
});
export function escapeHtml(s: string) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); }
