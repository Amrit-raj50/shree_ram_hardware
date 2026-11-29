import { revalidateTag } from "next/cache";
import { getOrCreateSettings } from "@/lib/admin-data";
import {
  jsonError,
  jsonOk,
  logServerError,
  validationErrorResponse,
} from "@/lib/api-response";
import { requireAdminApi } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { settingsSchema } from "@/lib/validators/settings";
import { Settings } from "@/models/Settings";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const settings = await getOrCreateSettings();
    return jsonOk({ settings });
  } catch (err) {
    logServerError("api:admin:settings:get", err);
    return jsonError("Failed to load shop settings.", 500);
  }
}

export async function PUT(request: Request) {
  const auth = await requireAdminApi(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid JSON request body.", 400);
    }

    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return validationErrorResponse(parsed.error);
    }

    await connectDB();

    const updated = await Settings.findOneAndUpdate(
      { singletonKey: "default" },
      { $set: { ...parsed.data, singletonKey: "default" } },
      { new: true, upsert: true, runValidators: true }
    ).lean();

    revalidateTag("settings", "max");
    return jsonOk({
      settings: {
        shopName: updated.shopName,
        shopNameHindi: updated.shopNameHindi ?? "",
        tagline: updated.tagline ?? "",
        address: updated.address ?? "",
        phone: updated.phone ?? "",
        whatsappNumber: updated.whatsappNumber ?? "",
        openingHours: updated.openingHours ?? "",
        mapLink: updated.mapLink ?? "",
        logoUrl: updated.logoUrl ?? "",
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    logServerError("api:admin:settings:put", err);
    return jsonError("Failed to save shop settings.", 500);
  }
}
