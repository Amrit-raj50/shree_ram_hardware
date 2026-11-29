import { jsonError, jsonOk, logServerError } from "@/lib/api-response";
import { clearAdminSessionCookie } from "@/lib/auth";

export async function POST() {
  try {
    await clearAdminSessionCookie();
    return jsonOk({ loggedOut: true });
  } catch (err) {
    logServerError("api:admin:logout", err);
    return jsonError("Unable to sign out.", 500);
  }
}
