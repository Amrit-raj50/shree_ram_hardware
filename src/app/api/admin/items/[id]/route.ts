import { revalidateTag } from "next/cache";
import { getAdminItemById, serializeItem } from "@/lib/admin-data";
import {
  jsonError,
  jsonOk,
  logServerError,
  validationErrorResponse,
} from "@/lib/api-response";
import { requireAdminApi } from "@/lib/auth";
import { deleteCloudinaryImageByUrl } from "@/lib/cloudinary";
import { connectDB } from "@/lib/db";
import { generateUniqueSlug } from "@/lib/slug";
import { objectIdSchema } from "@/lib/validators/category";
import { itemQuickPatchSchema, itemSchema } from "@/lib/validators/item";
import { Category } from "@/models/Category";
import { Item } from "@/models/Item";

type RouteContext = { params: Promise<{ id: string }> };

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

export async function GET(request: Request, context: RouteContext) {
  const auth = await requireAdminApi(request);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!objectIdSchema.safeParse(id).success) {
    return jsonError("Invalid item ID.", 400);
  }

  try {
    const item = await getAdminItemById(id);
    if (!item) {
      return jsonError("Item not found.", 404);
    }
    return jsonOk({ item });
  } catch (err) {
    logServerError("api:admin:items:id:get", err);
    return jsonError("Failed to load item.", 500);
  }
}

export async function PUT(request: Request, context: RouteContext) {
  const auth = await requireAdminApi(request);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!objectIdSchema.safeParse(id).success) {
    return jsonError("Invalid item ID.", 400);
  }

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

    const [existingItem, categoryExists] = await Promise.all([
      Item.findById(id),
      Category.exists({ _id: parsed.data.category }),
    ]);

    if (!existingItem) {
      return jsonError("Item not found.", 404);
    }
    if (!categoryExists) {
      return jsonError("Selected category does not exist.", 400, {
        category: ["Please choose an existing category."],
      });
    }

    const nameChanged = existingItem.name !== parsed.data.name;
    const nextSlug = nameChanged
      ? await generateUniqueSlug(parsed.data.name, async (candidate) => {
          const found = await Item.exists({
            slug: candidate,
            _id: { $ne: existingItem._id },
          });
          return Boolean(found);
        })
      : existingItem.slug;

    existingItem.name = parsed.data.name;
    existingItem.slug = nextSlug;
    existingItem.category = new Category({ _id: parsed.data.category })._id;
    existingItem.brand = parsed.data.brand;
    existingItem.sku = parsed.data.sku;
    existingItem.description = parsed.data.description;
    existingItem.set("specifications", parsed.data.specifications);
    existingItem.unit = parsed.data.unit;
    existingItem.price = parsed.data.price;
    existingItem.mrp = parsed.data.mrp;
    existingItem.priceOnRequest = parsed.data.priceOnRequest;
    existingItem.stockQuantity = parsed.data.stockQuantity;
    existingItem.lowStockThreshold = parsed.data.lowStockThreshold;
    existingItem.forceOutOfStock = parsed.data.forceOutOfStock;
    existingItem.showExactStock = parsed.data.showExactStock;
    existingItem.images = parsed.data.images;
    existingItem.isPublished = parsed.data.isPublished;

    await existingItem.save();

    const populated = await Item.findById(existingItem._id)
      .populate("category", "name slug")
      .lean();

    if (!populated) {
      return jsonError("Failed to reload updated item.", 500);
    }

    revalidateTag("catalog", "max");
    return jsonOk({ item: serializeItem(populated) });
  } catch (err) {
    const dup = isDuplicateKeyError(err);
    if (dup?.field === "sku") {
      return jsonError("SKU / Item code must be unique.", 409, {
        sku: ["Another item already uses this SKU / item code."],
      });
    }
    logServerError("api:admin:items:id:put", err);
    return jsonError("Failed to update item.", 500);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAdminApi(request);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!objectIdSchema.safeParse(id).success) {
    return jsonError("Invalid item ID.", 400);
  }

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid JSON request body.", 400);
    }

    const parsed = itemQuickPatchSchema.safeParse(body);
    if (!parsed.success) {
      return validationErrorResponse(parsed.error);
    }

    await connectDB();

    const item = await Item.findById(id);
    if (!item) {
      return jsonError("Item not found.", 404);
    }

    if (parsed.data.stockQuantity !== undefined) {
      item.stockQuantity = parsed.data.stockQuantity;
    }
    if (parsed.data.forceOutOfStock !== undefined) {
      item.forceOutOfStock = parsed.data.forceOutOfStock;
    }
    if (parsed.data.isArchived !== undefined) {
      item.isArchived = parsed.data.isArchived;
      if (parsed.data.isArchived) {
        item.isPublished = false;
      }
    }
    if (parsed.data.isPublished !== undefined && !item.isArchived) {
      item.isPublished = parsed.data.isPublished;
    }

    await item.save();

    const populated = await Item.findById(item._id)
      .populate("category", "name slug")
      .lean();

    if (!populated) {
      return jsonError("Failed to reload item.", 500);
    }

    revalidateTag("catalog", "max");
    return jsonOk({ item: serializeItem(populated) });
  } catch (err) {
    logServerError("api:admin:items:id:patch", err);
    return jsonError("Failed to update item.", 500);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireAdminApi(request);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!objectIdSchema.safeParse(id).success) {
    return jsonError("Invalid item ID.", 400);
  }

  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const permanent = searchParams.get("permanent") === "true";

    const item = await Item.findById(id);
    if (!item) {
      return jsonError("Item not found.", 404);
    }

    if (!permanent) {
      item.isArchived = true;
      item.isPublished = false;
      await item.save();
      revalidateTag("catalog", "max");
      return jsonOk({ archived: true, id: String(item._id) });
    }

    if (!item.isArchived) {
      return jsonError(
        "Archive the item before deleting it permanently.",
        400
      );
    }

    const imageUrls = [...(item.images ?? [])];
    await Item.deleteOne({ _id: item._id });

    // Only delete Cloudinary assets not referenced by any remaining item (e.g. duplicated items)
    for (const url of imageUrls) {
      const stillUsed = await Item.exists({ images: url });
      if (!stillUsed) {
        await deleteCloudinaryImageByUrl(url);
      }
    }

    revalidateTag("catalog", "max");
    return jsonOk({ deleted: true, id: String(item._id) });
  } catch (err) {
    logServerError("api:admin:items:id:delete", err);
    return jsonError("Failed to delete item.", 500);
  }
}
