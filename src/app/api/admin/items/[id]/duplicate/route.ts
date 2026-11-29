import { serializeItem } from "@/lib/admin-data";
import { jsonError, jsonOk, logServerError } from "@/lib/api-response";
import { requireAdminApi } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { generateUniqueSlug } from "@/lib/slug";
import { objectIdSchema } from "@/lib/validators/category";
import { Item } from "@/models/Item";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAdminApi(request);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!objectIdSchema.safeParse(id).success) {
    return jsonError("Invalid item ID.", 400);
  }

  try {
    await connectDB();

    const original = await Item.findById(id).lean();
    if (!original) {
      return jsonError("Item not found.", 404);
    }

    const copyName = `${original.name} (Copy)`.slice(0, 160);
    const slug = await generateUniqueSlug(copyName, async (candidate) => {
      const found = await Item.exists({ slug: candidate });
      return Boolean(found);
    });

    const created = await Item.create({
      name: copyName,
      slug,
      category: original.category,
      brand: original.brand ?? "",
      // Omit SKU so unique partial index does not collide with original
      description: original.description ?? "",
      specifications: original.specifications ?? [],
      unit: original.unit,
      price: original.price ?? null,
      mrp: original.mrp ?? null,
      priceOnRequest: original.priceOnRequest,
      stockQuantity: original.stockQuantity,
      lowStockThreshold: original.lowStockThreshold,
      forceOutOfStock: original.forceOutOfStock,
      showExactStock: original.showExactStock,
      images: original.images ?? [],
      isPublished: false,
      isArchived: false,
    });

    const populated = await Item.findById(created._id)
      .populate("category", "name slug")
      .lean();

    if (!populated) {
      return jsonError("Failed to reload duplicated item.", 500);
    }

    return jsonOk({ item: serializeItem(populated) }, 201);
  } catch (err) {
    logServerError("api:admin:items:duplicate", err);
    return jsonError("Failed to duplicate item.", 500);
  }
}
