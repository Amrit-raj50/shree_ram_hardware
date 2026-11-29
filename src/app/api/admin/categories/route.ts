import { revalidateTag } from "next/cache";
import { listAdminCategories } from "@/lib/admin-data";
import {
  jsonError,
  jsonOk,
  logServerError,
  validationErrorResponse,
} from "@/lib/api-response";
import { requireAdminApi } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { generateUniqueSlug } from "@/lib/slug";
import { categorySchema } from "@/lib/validators/category";
import { Category } from "@/models/Category";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const categories = await listAdminCategories();
    return jsonOk({ categories });
  } catch (err) {
    logServerError("api:admin:categories:get", err);
    return jsonError("Failed to load categories.", 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid JSON request body.", 400);
    }

    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return validationErrorResponse(parsed.error);
    }

    await connectDB();

    const duplicateName = await Category.findOne({
      name: { $regex: new RegExp(`^${parsed.data.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
    }).lean();

    if (duplicateName) {
      return jsonError("A category with this name already exists.", 409, {
        name: ["A category with this name already exists."],
      });
    }

    const slug = await generateUniqueSlug(parsed.data.name, async (candidate) => {
      const existing = await Category.exists({ slug: candidate });
      return Boolean(existing);
    });

    const maxOrderDoc = await Category.findOne()
      .sort({ sortOrder: -1 })
      .select("sortOrder")
      .lean();
    const nextOrder =
      parsed.data.sortOrder > 0
        ? parsed.data.sortOrder
        : (maxOrderDoc?.sortOrder ?? 0) + 1;

    const created = await Category.create({
      name: parsed.data.name,
      slug,
      sortOrder: nextOrder,
    });

    revalidateTag("catalog", "max");
    return jsonOk(
      {
        category: {
          id: String(created._id),
          name: created.name,
          slug: created.slug,
          sortOrder: created.sortOrder,
          itemCount: 0,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        },
      },
      201
    );
  } catch (err) {
    logServerError("api:admin:categories:post", err);
    return jsonError("Failed to create category.", 500);
  }
}
