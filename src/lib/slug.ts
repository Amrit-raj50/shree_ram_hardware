export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/['’"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return base || "item";
}

export async function generateUniqueSlug(
  baseText: string,
  exists: (candidate: string) => Promise<boolean>
): Promise<string> {
  const root = slugify(baseText);
  if (!(await exists(root))) {
    return root;
  }

  for (let i = 2; i <= 50; i += 1) {
    const candidate = `${root}-${i}`;
    if (!(await exists(candidate))) {
      return candidate;
    }
  }

  return `${root}-${Date.now().toString(36)}`;
}
