import { z } from "zod";
import { cleanText } from "@/lib/sanitize";

const optionalHttpUrl = z
  .string()
  .optional()
  .default("")
  .transform((v) => v.trim())
  .refine(
    (v) => v === "" || (/^https?:\/\//i.test(v) && z.url().safeParse(v).success),
    { error: "Must be a valid http:// or https:// URL." }
  )
  .refine((v) => v.length <= 500, {
    error: "URL must be 500 characters or fewer.",
  });

export const settingsSchema = z.object({
  shopName: z
    .string()
    .transform(cleanText)
    .pipe(
      z
        .string()
        .min(2, { error: "Shop name is required." })
        .max(100, { error: "Shop name must be 100 characters or fewer." })
    ),
  shopNameHindi: z
    .string()
    .optional()
    .default("")
    .transform((v) => cleanText(v))
    .refine((v) => v.length <= 120, {
      error: "Hindi shop name must be 120 characters or fewer.",
    }),
  tagline: z
    .string()
    .optional()
    .default("")
    .transform((v) => cleanText(v))
    .refine((v) => v.length <= 200, {
      error: "Tagline must be 200 characters or fewer.",
    }),
  address: z
    .string()
    .optional()
    .default("")
    .transform((v) => v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim())
    .refine((v) => v.length <= 400, {
      error: "Address must be 400 characters or fewer.",
    }),
  phone: z
    .string()
    .optional()
    .default("")
    .transform((v) => cleanText(v))
    .refine((v) => v.length <= 60, {
      error: "Phone must be 60 characters or fewer.",
    }),
  whatsappNumber: z
    .string()
    .optional()
    .default("")
    .transform((v) => cleanText(v))
    .refine((v) => v.length <= 60, {
      error: "WhatsApp number must be 60 characters or fewer.",
    }),
  openingHours: z
    .string()
    .optional()
    .default("")
    .transform((v) => cleanText(v))
    .refine((v) => v.length <= 200, {
      error: "Opening hours must be 200 characters or fewer.",
    }),
  mapLink: optionalHttpUrl,
  logoUrl: optionalHttpUrl,
});

export type SettingsInput = z.infer<typeof settingsSchema>;
