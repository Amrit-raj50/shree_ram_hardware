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
import { escapeRegex } from "@/lib/sanitize";
import { generateUniqueSlug } from "@/lib/slug";
import {
  categorySchema,
  deleteCategorySchema,
  objectIdSchema,
} from "@/lib/validators/category";
import { Category } from "@/models/Category";
import { Item } from "@/models/Item";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAdminApi(request);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!objectIdSchema.safeParse(id).success) {
    return jsonError("Invalid category ID.", 400);
  }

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

    const category = await Category.findById(id);
    if (!category) {
      return jsonError("Category not found.", 404);
    }

    const duplicate = await Category.findOne({
      _id: { $ne: category._id },
      name: { $regex: new RegExp(`^${escapeRegex(parsed.data.name)}$`, "i") },
    }).lean();

    if (duplicate) {
      return jsonError("Another category already has this name.", 409, {
        name: ["Another category already has this name."],
      });
    }

    if (category.name !== parsed.data.name) {
      category.slug = await generateUniqueSlug(parsed.data.name, async (cand) => {
        const found = await Category.exists({
          slug: cand,
          _id: { $ne: category._id },
        });
        return Boolean(found);
      });
    }

    category.name = parsed.data.name;
    category.sortOrder = parsed.data.sortOrder;
    await category.save();

    const itemCount = await Item.countDocuments({
      category: category._id,
      isArchived: false,
    });

    revalidateTag("catalog", "max");
    return jsonOk({
      category: {
        id: String(category._id),
        name: category.name,
        slug: category.slug,
        sortOrder: category.sortOrder,
        itemCount,
        createdAt: category.createdAt.toISOString(),
        updatedAt: category.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    logServerError("api:admin:categories:patch", err);
    return jsonError("Failed to update category.", 500);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireAdminApi(request);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!objectIdSchema.safeParse(id).success) {
    return jsonError("Invalid category ID.", 400);
  }

  try {
    let rawBody: unknown = {};
    const text = await request.text();
    if (text.trim()) {
      try {
        rawBody = JSON.parse(text);
      } catch {
        return jsonError("Invalid JSON request body.", 400);
      }
    }

    const parsedBody = deleteCategorySchema.safeParse(rawBody);
    if (!parsedBody.success) {
      return validationErrorResponse(parsedBody.error);
    }

    await connectDB();

    const category = await Category.findById(id);
    if (!category) {
      return jsonError("Category not found.", 404);
    }

    const totalReferencingItems = await Item.countDocuments({
      category: category._id,
    });

    if (totalReferencingItems > 0) {
      const targetId = parsedBody.data.moveToCategoryId;
      if (!targetId) {
        return jsonError(
          `Cannot delete "${category.name}" because ${totalReferencingItems} item(s) still belong to it. Move them to another category first.`,
          409
        );
      }

      if (targetId === String(category._id)) {
        return jsonError("Choose a different target category to move items into.", 400);
      }

      const targetExists = await Category.exists({ _id: targetId });
      if (!targetExists) {
        return jsonError("Selected destination category does not exist.", 400);
      }

      await Item.updateMany(
        { category: category._id },
        { $set: { category: new mongoose.Types.ObjectId(targetId) } }
      );
    }

    await Category.deleteOne({ _id: category._id });
    revalidateTag("catalog", "max");
    return jsonOk({ deleted: true, id: String(category._id) });
  } catch (err) {
    logServerError("api:admin:categories:delete", err);
    return jsonError("Failed to delete category.", 500);
  }
}
