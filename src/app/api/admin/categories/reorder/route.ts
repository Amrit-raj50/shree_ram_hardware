import { revalidateTag } from "next/cache";
import mongoose from "mongoose";
import {
  jsonError,
  jsonOk,
  logServerError,
  validationErrorResponse,
} from "@/lib/api-response";
import { requireAdminApi } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { reorderCategoriesSchema } from "@/lib/validators/category";
import { Category } from "@/models/Category";

export async function PATCH(request: Request) {
  const auth = await requireAdminApi(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid JSON request body.", 400);
    }

    const parsed = reorderCategoriesSchema.safeParse(body);
    if (!parsed.success) {
      return validationErrorResponse(parsed.error);
    }

    await connectDB();

    await Category.bulkWrite(
      parsed.data.orderedIds.map((id, index) => ({
        updateOne: {
          filter: { _id: new mongoose.Types.ObjectId(id) },
          update: { $set: { sortOrder: index + 1 } },
        },
      }))
    );

    revalidateTag("catalog", "max");
    return jsonOk({ reordered: true });
  } catch (err) {
    logServerError("api:admin:categories:reorder", err);
    return jsonError("Failed to reorder categories.", 500);
  }
}
