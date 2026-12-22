import { describe, expect, test } from "bun:test";
import {
  generateRandomToken,
  hashPin,
  safeEqualHex,
  sha256Hex,
  verifyPin,
} from "@/lib/crypto";

describe("crypto utilities", () => {
  test("generates distinct 32-byte hex tokens and hashes deterministically", () => {
    const a = generateRandomToken();
    const b = generateRandomToken();
    expect(a).toHaveLength(64);
    expect(b).toHaveLength(64);
    expect(a).not.toBe(b);
    expect(sha256Hex(a)).toBe(sha256Hex(a));
    expect(sha256Hex(a)).toHaveLength(64);
    expect(safeEqualHex(sha256Hex(a), sha256Hex(a))).toBe(true);
    expect(safeEqualHex(sha256Hex(a), sha256Hex(b))).toBe(false);
    expect(safeEqualHex("short", sha256Hex(a))).toBe(false);
    expect(safeEqualHex("zzzz", "zzzz")).toBe(false);
  });

  test("hashes and verifies 4-digit PINs with unique random salts", () => {
    const hash1 = hashPin("4829");
    const hash2 = hashPin("4829");
    expect(hash1).not.toBe(hash2); // unique salt per hash
    expect(hash1.includes(":")).toBe(true);

    expect(verifyPin("4829", hash1)).toBe(true);
    expect(verifyPin("4829", hash2)).toBe(true);
    expect(verifyPin("4820", hash1)).toBe(false);
    expect(verifyPin("0000", hash1)).toBe(false);
    expect(verifyPin("4829", "malformed")).toBe(false);
  });
});
