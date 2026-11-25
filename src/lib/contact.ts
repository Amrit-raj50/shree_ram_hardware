import { SHOP_NAME } from "./constants";

export function isPlaceholderValue(value: string | undefined | null): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  return trimmed.length === 0 || trimmed.startsWith("[Placeholder");
}

export function extractDialDigits(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

export function formatTelHref(phone: string): string | null {
  if (isPlaceholderValue(phone)) return null;
  const cleaned = extractDialDigits(phone);
  const digitCount = cleaned.replace(/\D/g, "").length;
  if (digitCount < 7) return null;
  return `tel:${cleaned}`;
}

export function formatWhatsAppHref(
  whatsappNumber: string,
  itemName?: string
): string | null {
  if (isPlaceholderValue(whatsappNumber)) return null;
  let digits = whatsappNumber.replace(/\D/g, "");
  if (digits.length < 10) return null;

  // Normalize 10-digit Indian mobile numbers to E.164 without '+'
  if (digits.length === 10) {
    digits = `91${digits}`;
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = `91${digits.slice(1)}`;
  }

  const message = itemName
    ? `Hello ${SHOP_NAME}, I want to ask about: ${itemName}`
    : `Hello ${SHOP_NAME}, I would like to enquire about an item.`;

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}
