import {
  jsonError,
  jsonOk,
  logServerError,
  validationErrorResponse,
} from "@/lib/api-response";
import {
  createAdminSessionCookie,
  verifyOwnerCredentials,
} from "@/lib/auth";
import { checkRateLimit, getClientIp, resetRateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validators/auth";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit("admin-login", ip, 10, 60_000);
    if (!rate.allowed) {
      return jsonError(
        "Too many login attempts. Please wait a moment and try again.",
        429,
        undefined,
        { "Retry-After": String(rate.retryAfterSeconds) }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid request body.", 400);
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return validationErrorResponse(parsed.error);
    }

    const result = await verifyOwnerCredentials(
      parsed.data.email,
      parsed.data.password
    );

    if (!result.valid) {
      return jsonError("Invalid email or password.", 401);
    }

    resetRateLimit("admin-login", ip);
    await createAdminSessionCookie(result.email);
    return jsonOk({ email: result.email });
  } catch (err) {
    logServerError("api:admin:login", err);
    return jsonError("Unable to sign in right now. Please try again.", 500);
  }
}
