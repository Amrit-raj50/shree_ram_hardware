import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "srh_admin_session";
export const SESSION_TTL_SECONDS = 24 * 60 * 60; // 24 hours

export interface AdminSession {
  email: string;
  role: "admin";
}

function getJwtSecretBytes(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "AUTH_SECRET must be configured and at least 32 characters long."
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signAdminToken(email: string): Promise<string> {
  const secretBytes = getJwtSecretBytes();
  return new SignJWT({ email, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("owner")
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(secretBytes);
}

export async function verifyAdminToken(
  token: string | undefined
): Promise<AdminSession | null> {
  if (!token) return null;
  try {
    const secretBytes = getJwtSecretBytes();
    const { payload } = await jwtVerify(token, secretBytes, {
      algorithms: ["HS256"],
    });
    if (
      payload.sub !== "owner" ||
      payload.role !== "admin" ||
      typeof payload.email !== "string"
    ) {
      return null;
    }
    return { email: payload.email, role: "admin" };
  } catch {
    return null;
  }
}
