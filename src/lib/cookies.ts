import { NextResponse } from "next/server";
import type { ReadonlyRequestCookies } from "next/dist/server/web/spec-extension/adapters/request-cookies";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 90; // 90 days

export function getHostCookieName(slug: string): string {
  return `cd_host_${slug}`;
}

export function getEditCookieName(slug: string): string {
  return `cd_edit_${slug}`;
}

function baseCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE_SECONDS,
  };
}

export function setHostCookie(
  response: NextResponse,
  slug: string,
  rawAdminToken: string
): void {
  response.cookies.set(
    getHostCookieName(slug),
    rawAdminToken,
    baseCookieOptions()
  );
}

export function setEditCookie(
  response: NextResponse,
  slug: string,
  participantId: string,
  rawEditToken: string
): void {
  response.cookies.set(
    getEditCookieName(slug),
    `${participantId}.${rawEditToken}`,
    baseCookieOptions()
  );
}

export function clearEditCookie(response: NextResponse, slug: string): void {
  response.cookies.set(getEditCookieName(slug), "", {
    ...baseCookieOptions(),
    maxAge: 0,
  });
}

export interface ParsedEditCookie {
  participantId: string;
  rawToken: string;
}

export function parseEditCookieValue(
  rawValue: string | undefined
): ParsedEditCookie | null {
  if (!rawValue) return null;
  const dotIndex = rawValue.indexOf(".");
  if (dotIndex <= 0 || dotIndex >= rawValue.length - 1) return null;
  const participantId = rawValue.slice(0, dotIndex);
  const rawToken = rawValue.slice(dotIndex + 1);
  if (!participantId || !rawToken) return null;
  return { participantId, rawToken };
}

export function readHostToken(
  cookieStore: ReadonlyRequestCookies,
  slug: string
): string | null {
  return cookieStore.get(getHostCookieName(slug))?.value ?? null;
}

export function readEditCookie(
  cookieStore: ReadonlyRequestCookies,
  slug: string
): ParsedEditCookie | null {
  return parseEditCookieValue(cookieStore.get(getEditCookieName(slug))?.value);
}
