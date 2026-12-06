import { pgTable, uuid, varchar, text, boolean, integer, timestamp, jsonb, pgEnum, index, uniqueIndex } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const projectStatus = pgEnum("project_status", ["draft", "published", "in_development", "paused", "archived"]);
export const messageStatus = pgEnum("message_status", ["unread", "read", "in_progress", "done", "archived", "spam"]);
export const skillLevel = pgEnum("skill_level", ["using", "learning", "used_in_project", "planned"]);
// Order / commission system (phase 2, 2026-11-30). Status machine, server-enforced:
//   invited → submitted (locked) → in_progress → delivered → completed.
// The client fills the form while "invited"; once submitted the order is
// read-only for both sides (only dates / status / internal notes change).
export const orderStatus = pgEnum("order_status", ["invited", "submitted", "in_progress", "delivered", "completed"]);
export const orderProjectType = pgEnum("order_project_type", ["website", "ai", "other"]);

export const admins = pgTable("admins", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: varchar("name", { length: 100 }),
  // TOTP 2FA (redesign v7, migration 0008): base32 secret (pending while
  // enrolment is unfinished — totp_enabled stays false until the first
  // code verifies), plus the enrolment flag. The secret must be treated
  // like the password hash: never returned to the frontend, never logged.
  totpSecret: text("totp_secret"),
  totpEnabled: boolean("totp_enabled").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
});

export const adminSessions = pgTable("admin_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  adminId: uuid("admin_id").notNull().references(() => admins.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  // TOTP 2FA (redesign v7, migration 0008): false while the session is
  // still waiting for the second factor; getCurrentAdmin() only accepts
  // verified sessions.
  totpVerified: boolean("totp_verified").default(false).notNull(),
  userAgent: text("user_agent"),
  ipAddress: varchar("ip_address", { length: 64 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
}, (t) => [index("admin_sessions_admin_idx").on(t.adminId), index("admin_sessions_expires_idx").on(t.expiresAt)]);

// TOTP backup codes (redesign v7, migration 0008): only SHA-256 hashes
// are stored — the plain code is shown to the admin ONCE at generation
// and never again. used_at null = unused; a code is consumed by setting
// used_at, atomically (WHERE used_at IS NULL), so it can never verify twice.
export const adminBackupCodes = pgTable("admin_backup_codes", {
  id: uuid("id").primaryKey().defaultRandom(),
  adminId: uuid("admin_id").notNull().references(() => admins.id, { onDelete: "cascade" }),
  codeHash: text("code_hash").notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("admin_backup_codes_admin_idx").on(t.adminId)]);

export const projectCategories = pgTable("project_categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  nameZh: varchar("name_zh", { length: 100 }).notNull(),
  nameEn: varchar("name_en", { length: 100 }).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const projectTags = pgTable("project_tags", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  name: varchar("name", { length: 100 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const projects = pgTable("projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: varchar("slug", { length: 200 }).notNull().unique(),
  categoryId: uuid("category_id").references(() => projectCategories.id, { onDelete: "set null" }),
  status: projectStatus("status").default("draft").notNull(),
  isPublicWhenInDevelopment: boolean("is_public_when_in_development").default(false).notNull(),
  featured: boolean("featured").default(false).notNull(),
  showOnHome: boolean("show_on_home").default(false).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  coverImageUrl: text("cover_image_url"),
  demoUrl: text("demo_url"),
  // Per-project demo-link status (Wei's clarification, 2026-11-29): each
  // project's demo site runs on free-tier hosts (e.g. Render), goes cold/sleep and
  // needs time to warm up when first opened. This is SEPARATE from the
  // site-wide site_status in site_settings — the site-wide mechanism stays.
  // Values: online 正常 / cooling 冷卻中 / waking 喚醒中 / offline 暫時離線.
  demoStatus: varchar("demo_status", { length: 20 }).default("online").notNull(),
  demoStatusMessageZh: text("demo_status_message_zh"),
  demoStatusMessageEn: text("demo_status_message_en"),
  githubUrl: text("github_url"),
  videoUrl: text("video_url"),
  techStack: jsonb("tech_stack").$type<string[]>().default([]),
  seoTitle: varchar("seo_title", { length: 200 }),
  seoDescription: text("seo_description"),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
}, (t) => [index("projects_status_idx").on(t.status), index("projects_slug_idx").on(t.slug), index("projects_sort_idx").on(t.sortOrder), index("projects_demo_status_idx").on(t.demoStatus)]);

export const projectTranslations = pgTable("project_translations", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  locale: varchar("locale", { length: 10 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  subtitle: text("subtitle"),
  summary: text("summary"),
  background: text("background"),
  problem: text("problem"),
  purpose: text("purpose"),
  features: text("features"),
  myRole: text("my_role"),
  process: text("process"),
  outcome: text("outcome"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [uniqueIndex("project_translations_unique").on(t.projectId, t.locale), index("project_translations_project_idx").on(t.projectId)]);

export const projectTagRelations = pgTable("project_tag_relations", {
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  tagId: uuid("tag_id").notNull().references(() => projectTags.id, { onDelete: "cascade" }),
}, (t) => [uniqueIndex("project_tag_unique").on(t.projectId, t.tagId)]);

export const projectImages = pgTable("project_images", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  mediaAssetId: uuid("media_asset_id").references(() => mediaAssets.id, { onDelete: "set null" }),
  url: text("url").notNull(),
  altText: varchar("alt_text", { length: 255 }),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("project_images_project_idx").on(t.projectId)]);

export const skillCategories = pgTable("skill_categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  nameZh: varchar("name_zh", { length: 100 }).notNull(),
  nameEn: varchar("name_en", { length: 100 }).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
});

export const skills = pgTable("skills", {
  id: uuid("id").primaryKey().defaultRandom(),
  categoryId: uuid("category_id").references(() => skillCategories.id, { onDelete: "set null" }),
  name: varchar("name", { length: 100 }).notNull(),
  // English display name. Some skill names are Chinese (e.g. 會員驗證與權限管理);
  // the English site must never render those, so the en name lives here
  // (seeded + editable in Admin → Skills). Null = fall back to `name`.
  nameEn: varchar("name_en", { length: 100 }),
  icon: varchar("icon", { length: 100 }),
  level: skillLevel("level").default("using").notNull(),
  descriptionZh: text("description_zh"),
  descriptionEn: text("description_en"),
  isPublic: boolean("is_public").default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("skills_public_idx").on(t.isPublic)]);

export const services = pgTable("services", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  icon: varchar("icon", { length: 100 }),
  imageUrl: text("image_url"),
  titleZh: varchar("title_zh", { length: 200 }).notNull(),
  titleEn: varchar("title_en", { length: 200 }).notNull(),
  descriptionZh: text("description_zh"),
  descriptionEn: text("description_en"),
  detailsZh: text("details_zh"),
  detailsEn: text("details_en"),
  isPublic: boolean("is_public").default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const contactMessages = pgTable("contact_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  publicId: varchar("public_id", { length: 20 }).notNull().unique(),
  name: varchar("name", { length: 100 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  type: varchar("type", { length: 50 }).notNull(),
  projectName: varchar("project_name", { length: 200 }),
  budget: varchar("budget", { length: 100 }),
  timeline: varchar("timeline", { length: 100 }),
  details: text("details").notNull(),
  status: messageStatus("status").default("unread").notNull(),
  ipAddress: varchar("ip_address", { length: 64 }),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("contact_messages_status_idx").on(t.status), index("contact_messages_created_idx").on(t.createdAt), index("contact_messages_email_idx").on(t.email)]);

export const mediaAssets = pgTable("media_assets", {
  id: uuid("id").primaryKey().defaultRandom(),
  filename: varchar("filename", { length: 255 }).notNull(),
  originalName: varchar("original_name", { length: 255 }),
  mimeType: varchar("mime_type", { length: 100 }).notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  url: text("url").notNull(),
  storageDriver: varchar("storage_driver", { length: 20 }).default("local").notNull(),
  usedBy: text("used_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("media_assets_created_idx").on(t.createdAt)]);

export const siteSettings = pgTable("site_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value"),
  valueZh: text("value_zh"),
  valueEn: text("value_en"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const analyticsEvents = pgTable("analytics_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  anonId: varchar("anon_id", { length: 64 }).notNull(),
  path: text("path").notNull(),
  projectId: uuid("project_id").references(() => projects.id, { onDelete: "set null" }),
  referrerType: varchar("referrer_type", { length: 50 }),
  deviceType: varchar("device_type", { length: 20 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("analytics_events_path_idx").on(t.path), index("analytics_events_created_idx").on(t.createdAt), index("analytics_events_anon_idx").on(t.anonId)]);

export const analyticsDailyStats = pgTable("analytics_daily_stats", {
  id: uuid("id").primaryKey().defaultRandom(),
  date: varchar("date", { length: 10 }).notNull().unique(),
  visitors: integer("visitors").default(0).notNull(),
  pageViews: integer("page_views").default(0).notNull(),
  projectViews: integer("project_views").default(0).notNull(),
  contactSubmissions: integer("contact_submissions").default(0).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const adminActivityLogs = pgTable("admin_activity_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  adminId: uuid("admin_id").references(() => admins.id, { onDelete: "set null" }),
  action: varchar("action", { length: 100 }).notNull(),
  entityType: varchar("entity_type", { length: 50 }),
  entityId: varchar("entity_id", { length: 100 }),
  detail: text("detail"),
  ipAddress: varchar("ip_address", { length: 64 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("admin_activity_created_idx").on(t.createdAt)]);

// Admin error logs (2026-12-01): copyable record of admin-area failures —
// code, message, detail JSON (route, setting key, HTTP status, origin
// present/absent), admin. Kept to the newest 500 rows (pruned on insert
// in src/lib/error-log.ts). Browser roles never read this table (deny
// policy in migration 0007, same convention as 0006).
export const adminErrorLogs = pgTable("admin_error_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 50 }).notNull(),
  message: text("message").notNull(),
  detail: text("detail"),
  adminId: uuid("admin_id").references(() => admins.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("admin_error_logs_created_idx").on(t.createdAt)]);

// --- Order / commission system (phase 2) ---
// tokenHash is the SHA-256 of the invite token; the raw token is NEVER stored
// (it is shown once to the admin at creation and sent once by email). A token
// is scoped to exactly one order, expires (default 7 days, setting
// `order_link_expiry_days`), and is useless after the client submits — the
// order page then shows the locked read-only view. NO price/amount field
// exists anywhere in this system, by design.
export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  tokenHash: text("token_hash").notNull().unique(),
  clientName: varchar("client_name", { length: 100 }).notNull(),
  clientEmail: varchar("client_email", { length: 255 }).notNull(),
  locale: varchar("locale", { length: 10 }).default("zh-TW").notNull(),
  projectType: orderProjectType("project_type").default("website").notNull(),
  projectTitle: varchar("project_title", { length: 200 }),
  description: text("description"),
  requirements: text("requirements"),
  referenceLinks: text("reference_links"),
  desiredDate: varchar("desired_date", { length: 10 }),
  status: orderStatus("status").default("invited").notNull(),
  startDate: varchar("start_date", { length: 10 }),
  estimatedDate: varchar("estimated_date", { length: 10 }),
  internalNotes: text("internal_notes"),
  contactMessageId: uuid("contact_message_id").references(() => contactMessages.id, { onDelete: "set null" }),
  inviteEmailSentAt: timestamp("invite_email_sent_at", { withTimezone: true }),
  // invite_email_status: "sent" | "not_sent_provider_unset" | "failed"
  inviteEmailStatus: varchar("invite_email_status", { length: 40 }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("orders_status_idx").on(t.status), index("orders_email_idx").on(t.clientEmail), index("orders_expires_idx").on(t.expiresAt), index("orders_created_idx").on(t.createdAt)]);

// Activity / message log for an order: invite + submit + status/date updates
// + every email Wei sends the client from the order page. direction:
// "system" (invite/submit/status), "admin_to_client" (email from Wei),
// "client_to_admin" (reserved — the client has no message channel yet).
export const orderMessages = pgTable("order_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  direction: varchar("direction", { length: 20 }).notNull(),
  kind: varchar("kind", { length: 30 }).notNull(),
  subject: varchar("subject", { length: 200 }),
  body: text("body"),
  emailSent: boolean("email_sent").default(false).notNull(),
  emailError: text("email_error"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [index("order_messages_order_idx").on(t.orderId), index("order_messages_created_idx").on(t.createdAt)]);

export const projectsRelations = relations(projects, ({ many, one }) => ({
  translations: many(projectTranslations),
  images: many(projectImages),
  category: one(projectCategories, { fields: [projects.categoryId], references: [projectCategories.id] }),
}));
export const projectTranslationsRelations = relations(projectTranslations, ({ one }) => ({
  project: one(projects, { fields: [projectTranslations.projectId], references: [projects.id] }),
}));
