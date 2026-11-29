import { revalidateTag } from "next/cache";
import { listAdminItems, serializeItem } from "@/lib/admin-data";
import {
  jsonError,
  jsonOk,
  logServerError,
  validationErrorResponse,
} from "@/lib/api-response";
import { requireAdminApi } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { generateUniqueSlug } from "@/lib/slug";
import { itemSchema } from "@/lib/validators/item";
import { Category } from "@/models/Category";
import { Item } from "@/models/Item";

function isDuplicateKeyError(err: unknown): { field?: string } | null {
  if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: number }).code === 11000
  ) {
    const keyPattern = (err as { keyPattern?: Record<string, unknown> })
      .keyPattern;
    const field = keyPattern ? Object.keys(keyPattern)[0] : undefined;
    return { field };
  }
  return null;
}

export async function GET(request: Request) {
  const auth = await requireAdminApi(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const result = await listAdminItems({
      q: searchParams.get("q") ?? undefined,
      category: searchParams.get("category") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      page: Number(searchParams.get("page") ?? "1") || 1,
      limit: Number(searchParams.get("limit") ?? "20") || 20,
    });
    return jsonOk(result);
  } catch (err) {
    logServerError("api:admin:items:get", err);
    return jsonError("Failed to load items.", 500);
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

    const parsed = itemSchema.safeParse(body);
    if (!parsed.success) {
      return validationErrorResponse(parsed.error);
    }

    await connectDB();

    const categoryExists = await Category.exists({ _id: parsed.data.category });
    if (!categoryExists) {
      return jsonError("Selected category does not exist.", 400, {
        category: ["Please choose an existing category."],
      });
    }

    const slug = await generateUniqueSlug(parsed.data.name, async (candidate) => {
      const existing = await Item.exists({ slug: candidate });
      return Boolean(existing);
    });

    const created = await Item.create({
      ...parsed.data,
      slug,
      isArchived: false,
    });

    const populated = await Item.findById(created._id)
      .populate("category", "name slug")
      .lean();

    if (!populated) {
      return jsonError("Item was saved but could not be reloaded.", 500);
    }

    revalidateTag("catalog", "max");
    return jsonOk({ item: serializeItem(populated) }, 201);
  } catch (err) {
    const dup = isDuplicateKeyError(err);
    if (dup) {
      if (dup.field === "sku") {
        return jsonError("SKU / Item code must be unique.", 409, {
          sku: ["Another item already uses this SKU / item code."],
        });
      }
      return jsonError("An item with conflicting unique details already exists.", 409);
    }
    logServerError("api:admin:items:post", err);
    return jsonError("Failed to create item.", 500);
  }
}
