import { z } from "zod";
import { cleanText } from "@/lib/sanitize";

export const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, { error: "Invalid record identifier." });

export const categorySchema = z.object({
  name: z
    .string()
    .transform(cleanText)
    .pipe(
      z
        .string()
        .min(2, { error: "Category name must be at least 2 characters." })
        .max(80, { error: "Category name must be 80 characters or fewer." })
    ),
  sortOrder: z.coerce
    .number({ error: "Sort order must be a number." })
    .int({ error: "Sort order must be a whole number." })
    .min(0, { error: "Sort order cannot be negative." })
    .max(9999, { error: "Sort order is too large." })
    .default(0),
});

export const reorderCategoriesSchema = z.object({
  orderedIds: z
    .array(objectIdSchema)
    .min(1, { error: "At least one category ID is required." })
    .max(200),
});

export const deleteCategorySchema = z.object({
  moveToCategoryId: objectIdSchema.optional(),
});

export type CategoryInput = z.infer<typeof categorySchema>;
