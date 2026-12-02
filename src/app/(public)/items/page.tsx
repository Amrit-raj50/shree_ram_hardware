import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Package } from "lucide-react";
import { CatalogFilterBar } from "@/components/store/CatalogFilterBar";
import { ItemCard } from "@/components/store/ItemCard";
import { SHOP_NAME } from "@/lib/constants";
import {
  getPublicCategories,
  listPublicItems,
  type PublicSortOption,
} from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Catalog",
  description: `Search and browse hardware, tools, plumbing, and electrical items available at ${SHOP_NAME}.`,
  openGraph: {
    title: `Catalog | ${SHOP_NAME}`,
    siteName: SHOP_NAME,
    type: "website",
  },
};

interface CatalogSearchParams {
  q?: string;
  category?: string;
  inStock?: string;
  sort?: string;
  page?: string;
}

async function CatalogContent({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const sp = await searchParams;
  const q = sp.q ?? "";
  const categorySlug = sp.category ?? "";
  const inStockOnly = sp.inStock === "1" || sp.inStock === "true";
  const sort: PublicSortOption =
    sp.sort === "name" || sp.sort === "price_asc" ? sp.sort : "newest";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const [categories, result] = await Promise.all([
    getPublicCategories(),
    listPublicItems({
      q,
      categorySlug,
      inStockOnly,
      sort,
      page,
      limit: 12,
    }),
  ]);

  function pageHref(targetPage: number) {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (categorySlug) params.set("category", categorySlug);
    if (inStockOnly) params.set("inStock", "1");
    if (sort !== "newest") params.set("sort", sort);
    if (targetPage > 1) params.set("page", String(targetPage));
    const qs = params.toString();
    return qs ? `/items?${qs}` : "/items";
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          {result.activeCategory
            ? result.activeCategory.name
            : "Product Catalog"}
        </h1>
        <p className="text-sm text-slate-600">
          Showing {result.items.length} of {result.total} available item
          {result.total === 1 ? "" : "s"} at {SHOP_NAME}.
        </p>
      </div>

      <CatalogFilterBar
        key={`${q}|${categorySlug}|${inStockOnly}|${sort}`}
        categories={categories}
        initialQuery={q}
        initialCategory={categorySlug}
        initialInStock={inStockOnly}
        initialSort={sort}
      />

      {result.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
          <Package className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="text-lg font-semibold text-slate-900">
            No matching items found
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Try searching with a different keyword, clearing filters, or
            contacting {SHOP_NAME} directly to ask if an item is available in
            store.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-2">
            <Link
              href="/items"
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Show All Items
            </Link>
            <Link
              href="/contact"
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Contact Shop
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {result.items.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>

          {result.totalPages > 1 ? (
            <nav
              aria-label="Catalog pagination"
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3"
            >
              <span className="text-sm text-slate-600">
                Page {result.page} of {result.totalPages}
              </span>
              <div className="flex gap-2">
                <Link
                  href={pageHref(Math.max(1, result.page - 1))}
                  aria-disabled={result.page <= 1}
                  className={`rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold ${
                    result.page <= 1
                      ? "pointer-events-none opacity-40"
                      : "hover:bg-slate-50"
                  }`}
                >
                  Previous
                </Link>
                <Link
                  href={pageHref(Math.min(result.totalPages, result.page + 1))}
                  aria-disabled={result.page >= result.totalPages}
                  className={`rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold ${
                    result.page >= result.totalPages
                      ? "pointer-events-none opacity-40"
                      : "hover:bg-slate-50"
                  }`}
                >
                  Next
                </Link>
              </div>
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}

export default function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-slate-500">
          Loading catalog...
        </div>
      }
    >
      <CatalogContent searchParams={searchParams} />
    </Suspense>
  );
}
