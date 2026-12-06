// TOTP 2FA (redesign v7) — server-only helpers.
//
// The admin signs in with password first; when TOTP is enabled the login
// route creates a *pending* session (totp_verified = false) and the second
// step verifies a 6-digit code from an authenticator app (or a one-time
// backup code) before the session becomes usable. Secrets are stored in
// plaintext on the admins row (they must be — the server has to generate
// codes from them), so the table must stay behind the same deny policies
// as the password hash (see migration 0008). Backup codes are stored
// ONLY as SHA-256 hashes and are single-use.
import { generateSecret as otpGenerateSecret, generateSync, verifySync, generateURI } from "otplib";
import { createHash, randomInt, timingSafeEqual } from "crypto";

export const TOTP_ISSUER = "En.DEV";
/** One 30-second time step either side is accepted (clock skew). */
export const TOTP_WINDOW_SECONDS = 30;
export const BACKUP_CODE_COUNT = 10;

/** Fresh random base32 secret for a new TOTP enrolment. */
export function generateSecret(): string {
  return otpGenerateSecret();
}

/** otpauth:// URL the authenticator app scans (issuer "En.DEV", label = admin email). */
export function getOtpAuthUrl(secret: string, email: string): string {
  return generateURI({ issuer: TOTP_ISSUER, label: email, secret });
}

/** Verify a 6-digit TOTP code against a secret, accepting ±1 time step. */
export function verifyTotp(code: string, secret: string): boolean {
  const token = code.replace(/[\s-]/g, "");
  if (!/^\d{6}$/.test(token)) return false;
  if (!secret) return false;
  try {
    return verifySync({ secret, token, epochTolerance: TOTP_WINDOW_SECONDS }).valid;
  } catch {
    return false;
  }
}

/** Generate a TOTP code for a secret at "now" (tests / live checks only). */
export function generateTotpCode(secret: string): string {
  return generateSync({ secret });
}

// --- Backup codes ---------------------------------------------------------
// Human-typable 8-character codes, shown grouped as XXXX-XXXX. The
// alphabet drops easily confused characters (0/O, 1/I/L) so a code read
// off a printed sheet still types correctly. Only the SHA-256 hash of
// the ungrouped, upper-cased code is ever stored.

const BACKUP_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateBackupCodes(count: number = BACKUP_CODE_COUNT): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    let raw = "";
    for (let j = 0; j < 8; j++) raw += BACKUP_ALPHABET[randomInt(BACKUP_ALPHABET.length)];
    codes.push(`${raw.slice(0, 4)}-${raw.slice(4)}`);
  }
  return codes;
}

/** Normalise a user-typed backup code for hashing/comparison. */
export function normalizeBackupCode(code: string): string {
  return code.replace(/[\s-]/g, "").toUpperCase();
}

/** SHA-256 hex of the normalised code — the only form ever stored. */
export function hashBackupCode(code: string): string {
  return createHash("sha256").update(normalizeBackupCode(code)).digest("hex");
}

/**
 * Constant-time check of a code against stored hashes. Returns the
 * matching stored hash, or null. The caller must then consume that hash
 * (set used_at) atomically — a hash whose row is already used must not
 * be in the list passed here, so a used code can never verify twice.
 */
export function verifyBackupCode(code: string, storedHashes: string[]): string | null {
  const candidate = Buffer.from(hashBackupCode(code), "utf8");
  for (const stored of storedHashes) {
    const buf = Buffer.from(stored, "utf8");
    if (buf.length === candidate.length && timingSafeEqual(buf, candidate)) return stored;
  }
  return null;
}
