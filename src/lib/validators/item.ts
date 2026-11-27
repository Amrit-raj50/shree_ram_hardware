import { z } from "zod";
import { ITEM_UNITS, MAX_ITEM_IMAGES } from "@/lib/constants";
import { cleanText } from "@/lib/sanitize";
import { objectIdSchema } from "./category";

const httpUrlSchema = z
  .string()
  .trim()
  .url({ error: "Must be a valid image URL." })
  .refine((u) => /^https?:\/\//i.test(u), {
    error: "Image URL must start with http:// or https://.",
  });

const optionalNumberSchema = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (val === "" || val === null || val === undefined) return null;
    const num = Number(val);
    return Number.isNaN(num) ? NaN : num;
  })
  .refine((val) => val === null || (!Number.isNaN(val) && Number.isFinite(val) && val >= 0), {
    error: "Must be a valid non-negative number.",
  });

export const specificationSchema = z.object({
  label: z
    .string()
    .transform(cleanText)
    .pipe(
      z
        .string()
        .min(1, { error: "Specification label is required." })
        .max(80, { error: "Label must be 80 characters or fewer." })
    ),
  value: z
    .string()
    .transform(cleanText)
    .pipe(
      z
        .string()
        .min(1, { error: "Specification value is required." })
        .max(200, { error: "Value must be 200 characters or fewer." })
    ),
});

export const itemSchema = z
  .object({
    name: z
      .string()
      .transform(cleanText)
      .pipe(
        z
          .string()
          .min(2, { error: "Item name must be at least 2 characters." })
          .max(160, { error: "Item name must be 160 characters or fewer." })
      ),
    category: objectIdSchema,
    brand: z
      .string()
      .optional()
      .default("")
      .transform((v) => cleanText(v))
      .refine((v) => v.length <= 80, {
        error: "Brand must be 80 characters or fewer.",
      }),
    sku: z
      .string()
      .optional()
      .default("")
      .transform((v) => {
        const cleaned = cleanText(v);
        return cleaned.length > 0 ? cleaned : undefined;
      })
      .refine((v) => v === undefined || v.length <= 64, {
        error: "SKU must be 64 characters or fewer.",
      }),
    description: z
      .string()
      .optional()
      .default("")
      .transform((v) => v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim())
      .refine((v) => v.length <= 3000, {
        error: "Description must be 3000 characters or fewer.",
      }),
    specifications: z
      .array(specificationSchema)
      .max(25, { error: "Maximum 25 specifications allowed." })
      .default([]),
    unit: z.enum(ITEM_UNITS, { error: "Select a valid unit." }),
    price: optionalNumberSchema,
    mrp: optionalNumberSchema,
    priceOnRequest: z.boolean().default(false),
    stockQuantity: z.coerce
      .number({ error: "Stock quantity must be a number." })
      .int({ error: "Stock quantity must be a whole number." })
      .min(0, { error: "Stock quantity cannot be negative." })
      .max(1_000_000, { error: "Stock quantity is too large." }),
    lowStockThreshold: z.coerce
      .number({ error: "Low stock threshold must be a number." })
      .int({ error: "Low stock threshold must be a whole number." })
      .min(0, { error: "Low stock threshold cannot be negative." })
      .max(100_000, { error: "Low stock threshold is too large." }),
    forceOutOfStock: z.boolean().default(false),
    showExactStock: z.boolean().default(false),
    images: z
      .array(httpUrlSchema)
      .max(MAX_ITEM_IMAGES, {
        error: `Maximum ${MAX_ITEM_IMAGES} images allowed.`,
      })
      .default([]),
    isPublished: z.boolean().default(false),
  })
  .refine(
    (data) =>
      data.price === null ||
      data.mrp === null ||
      data.mrp >= data.price,
    {
      path: ["mrp"],
      error: "MRP cannot be less than selling price.",
    }
  );

export const itemQuickPatchSchema = z
  .object({
    stockQuantity: z.coerce
      .number()
      .int()
      .min(0)
      .max(1_000_000)
      .optional(),
    forceOutOfStock: z.boolean().optional(),
    isPublished: z.boolean().optional(),
    isArchived: z.boolean().optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    error: "At least one field must be provided.",
  });

export type ItemInput = z.input<typeof itemSchema>;
export type ItemParsed = z.output<typeof itemSchema>;
export type ItemQuickPatchInput = z.infer<typeof itemQuickPatchSchema>;
