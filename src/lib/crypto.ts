import crypto from "node:crypto";

const SCRYPT_KEY_LENGTH = 64;
const HEX_REGEX = /^[0-9a-f]+$/i;

/**
 * Generate a 32-byte cryptographically random token as a 64-char hex string.
 */
export function generateRandomToken(byteLength = 32): string {
  return crypto.randomBytes(byteLength).toString("hex");
}

/**
 * Hash a high-entropy token (adminToken or editToken) with SHA-256 hex.
 */
export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

/**
 * Constant-time comparison between two hex digests/strings of equal length.
 */
export function safeEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  if (!HEX_REGEX.test(a) || !HEX_REGEX.test(b)) return false;
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Hash a 4-digit PIN using scrypt with a unique 16-byte random salt.
 * Stored format: "${saltHex}:${derivedKeyHex}".
 */
export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(pin, salt, SCRYPT_KEY_LENGTH).toString("hex");
  return `${salt}:${derived}`;
}

/**
 * Verify a candidate 4-digit PIN against a stored "${saltHex}:${derivedKeyHex}" hash
 * using constant-time comparison.
 */
export function verifyPin(pin: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex || !HEX_REGEX.test(expectedHex)) return false;
  const derived = crypto.scryptSync(pin, salt, SCRYPT_KEY_LENGTH);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}
