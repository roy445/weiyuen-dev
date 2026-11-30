// Pluggable object-storage abstraction.
// local = dev only (public/uploads, lost on redeploy — never use in production).
// s3    = S3-compatible (Cloudflare R2 / Supabase Storage / AWS S3) via env vars.
// Production MUST use STORAGE_DRIVER=s3.
// S3 env vars (see .env.example / DEPLOY.md §3): S3_ENDPOINT, S3_BUCKET,
// S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_REGION (default ap-southeast-1;
// use "auto" for Cloudflare R2), S3_PUBLIC_BASE_URL, S3_FORCE_PATH_STYLE.
import { randomUUID } from "crypto";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

export const ALLOWED_IMAGE_MIME = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
export const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_MB ?? 5) * 1024 * 1024;

const MAGIC: Record<string, number[]> = {
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/png": [0x89, 0x50, 0x4e, 0x47],
  "image/gif": [0x47, 0x49, 0x46],
  "image/webp": [0x52, 0x49, 0x46, 0x46],
};
export function validateImageFile(buf: Buffer, mime: string): string | null {
  if (!ALLOWED_IMAGE_MIME.includes(mime)) return "Unsupported file type.";
  if (buf.length > MAX_UPLOAD_BYTES) return "File too large (max 5 MB).";
  // AVIF (P-07): previously MIME-only. Now check the ftyp box: bytes 4-7 must
  // be "ftyp" and the brand at bytes 8-11 must be "avif" or "avis".
  if (mime === "image/avif") {
    if (buf.length < 12) return "File content does not match its type.";
    const ftyp = buf.subarray(4, 8).toString("ascii") === "ftyp";
    const brand = buf.subarray(8, 12).toString("ascii");
    return ftyp && (brand === "avif" || brand === "avis") ? null : "File content does not match its type.";
  }
  const magic = MAGIC[mime];
  if (magic && !magic.every((b, i) => buf[i] === b)) return "File content does not match its type.";
  return null;
}
export function safeFilename(mime: string): string {
  const ext = mime.split("/")[1]?.replace("jpeg", "jpg") ?? "bin";
  return `${randomUUID()}.${ext}`;
}
export interface StorageAdapter { save(buf: Buffer, filename: string, mime: string): Promise<string>; delete(url: string): Promise<void>; }
class LocalAdapter implements StorageAdapter {
  async save(buf: Buffer, filename: string) {
    const dir = path.join(process.cwd(), process.env.LOCAL_UPLOAD_DIR ?? "public/uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, filename), buf);
    return `/uploads/${filename}`;
  }
  async delete(url: string) {
    const { unlink } = await import("fs/promises");
    // Only the basename inside public/uploads is ever deleted (P-08): a
    // crafted URL can never traverse out of the upload directory.
    const base = path.join(process.cwd(), process.env.LOCAL_UPLOAD_DIR ?? "public/uploads");
    const target = path.resolve(base, path.basename(url));
    if (target !== base && !target.startsWith(base + path.sep)) return;
    try { await unlink(target); } catch { /* already gone */ }
  }
}
class S3Adapter implements StorageAdapter {
  private client: S3Client | null = null;
  private bucket = "";
  private publicBaseUrl = "";
  private endpoint = "";
  private configured(): boolean {
    const endpoint = process.env.S3_ENDPOINT, bucket = process.env.S3_BUCKET,
      key = process.env.S3_ACCESS_KEY_ID, secret = process.env.S3_SECRET_ACCESS_KEY;
    if (!endpoint || !bucket || !key || !secret) return false;
    if (!this.client) {
      this.endpoint = endpoint.replace(/\/$/, "");
      this.bucket = bucket;
      this.publicBaseUrl = (process.env.S3_PUBLIC_BASE_URL ?? "").replace(/\/$/, "");
      this.client = new S3Client({
        endpoint: this.endpoint,
        region: process.env.S3_REGION || "ap-southeast-1",
        credentials: { accessKeyId: key, secretAccessKey: secret },
        forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
      });
    }
    return true;
  }
  // Files are always uploaded with a flat, random key (= the safe filename),
  // so the key is the last path segment of any URL this adapter returned.
  private keyFromUrl(url: string): string {
    try {
      const pathname = new URL(url).pathname.replace(/^\/+/, "");
      const parts = pathname.split("/").filter(Boolean);
      return decodeURIComponent(parts[parts.length - 1] ?? "");
    } catch {
      return url.split("/").filter(Boolean).pop() ?? "";
    }
  }
  async save(buf: Buffer, filename: string, mime: string): Promise<string> {
    if (!this.configured() || !this.client) {
      throw new Error("S3 storage is not configured. Set S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY.");
    }
    await this.client.send(new PutObjectCommand({
      Bucket: this.bucket, Key: filename, Body: buf, ContentType: mime,
    }));
    // Public URL: prefer the configured public base (CDN / R2 public domain);
    // otherwise fall back to <endpoint>/<bucket>/<key>.
    return this.publicBaseUrl
      ? `${this.publicBaseUrl}/${filename}`
      : `${this.endpoint}/${this.bucket}/${filename}`;
  }
  async delete(url: string): Promise<void> {
    if (!this.configured() || !this.client) {
      throw new Error("S3 storage is not configured. Set S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY.");
    }
    const key = this.keyFromUrl(url);
    if (!key) return;
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}
export function getStorage(): StorageAdapter {
  return process.env.STORAGE_DRIVER === "s3" ? new S3Adapter() : new LocalAdapter();
}
export function storageDriver(): string { return process.env.STORAGE_DRIVER ?? "local"; }
