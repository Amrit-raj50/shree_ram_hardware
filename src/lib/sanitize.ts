/**
 * Normalize whitespace and strip ASCII control characters from plain text input.
 */
export function cleanText(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, " ").trim();
}

/**
 * Escape user input before building a MongoDB $regex filter.
 */
export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
