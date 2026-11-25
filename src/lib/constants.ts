export const SHOP_NAME = "Shree Ram Hardware" as const;

export const ITEM_UNITS = [
  "piece",
  "pair",
  "set",
  "box",
  "packet",
  "kg",
  "gram",
  "litre",
  "metre",
  "feet",
  "roll",
  "bag",
] as const;

export type ItemUnit = (typeof ITEM_UNITS)[number];

export const AVAILABILITY_STATUSES = [
  "in_stock",
  "low_stock",
  "out_of_stock",
] as const;

export type AvailabilityStatus = (typeof AVAILABILITY_STATUSES)[number];

export const AVAILABILITY_LABELS: Record<AvailabilityStatus, string> = {
  in_stock: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Out of stock",
};

export const MAX_ITEM_IMAGES = 4;
export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const PLACEHOLDER_SETTINGS = {
  shopName: SHOP_NAME,
  shopNameHindi: "",
  tagline: "[Placeholder: Add shop tagline in Admin Settings]",
  address: "[Placeholder: Add shop street address, landmark, city and PIN code]",
  phone: "[Placeholder: Add shop phone number]",
  whatsappNumber: "[Placeholder: Add 10-digit WhatsApp number]",
  openingHours: "[Placeholder: e.g. Mon-Sat 9:00 AM - 8:00 PM]",
  mapLink: "",
  logoUrl: "",
} as const;
