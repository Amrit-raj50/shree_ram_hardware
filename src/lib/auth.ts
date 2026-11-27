import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { jsonError, logServerError } from "./api-response";
import { checkRateLimit, getClientIp } from "./rate-limit";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signAdminToken,
  verifyAdminToken,
  type AdminSession,
} from "./session-token";

export type { AdminSession };
export { SESSION_COOKIE_NAME, SESSION_TTL_SECONDS, verifyAdminToken };

// Valid bcrypt hash used for constant-time comparison when email does not match
const DUMMY_BCRYPT_HASH =
  "$2b$12$C6UzMDM.H6dfI/f/IKcEeO6V6/3sH0W6mK2wF8W5u1p6dX7p3b1yW";

export async function verifyOwnerCredentials(
  emailInput: string,
  passwordInput: string
): Promise<{ valid: boolean; email: string }> {
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const configuredHash = process.env.ADMIN_PASSWORD_HASH?.trim();

  if (!configuredEmail || !configuredHash) {
    logServerError(
      "auth:config",
      new Error("ADMIN_EMAIL or ADMIN_PASSWORD_HASH is missing")
    );
    return { valid: false, email: "" };
  }

  const normalizedInputEmail = emailInput.trim().toLowerCase();
  const emailMatches = normalizedInputEmail === configuredEmail;
  const hashToCheck = emailMatches ? configuredHash : DUMMY_BCRYPT_HASH;

  const passwordMatches = await bcrypt.compare(passwordInput, hashToCheck);
  return {
    valid: emailMatches && passwordMatches,
    email: configuredEmail,
  };
}

export async function createAdminSessionCookie(email: string): Promise<void> {
  const token = await signAdminToken(email);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifyAdminToken(token);
}

export async function requireAdminPage(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }
  return session;
}

export async function requireAdminApi(
  request: Request
): Promise<
  | { session: AdminSession; errorResponse?: never }
  | { session?: never; errorResponse: NextResponse }
> {
  const ip = getClientIp(request);
  const rate = checkRateLimit("admin-api", ip, 120, 60_000);
  if (!rate.allowed) {
    return {
      errorResponse: jsonError(
        "Too many requests. Please wait a moment and try again.",
        429,
        undefined,
        { "Retry-After": String(rate.retryAfterSeconds) }
      ),
    };
  }

  const session = await getAdminSession();
  if (!session) {
    return {
      errorResponse: jsonError("Authentication required.", 401),
    };
  }

  return { session };
}
