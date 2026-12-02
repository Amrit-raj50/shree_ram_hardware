"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { PublicCategory, PublicSortOption } from "@/lib/public-data";

interface CatalogFilterBarProps {
  categories: PublicCategory[];
  initialQuery: string;
  initialCategory: string;
  initialInStock: boolean;
  initialSort: PublicSortOption;
}

export function CatalogFilterBar({
  categories,
  initialQuery,
  initialCategory,
  initialInStock,
  initialSort,
}: CatalogFilterBarProps) {
  const router = useRouter();
  const [q, setQ] = useState(initialQuery);

  function pushParams(overrides: {
    q?: string;
    category?: string;
    inStock?: boolean;
    sort?: PublicSortOption;
  }) {
    const params = new URLSearchParams();
    const nextQ = (overrides.q ?? q).trim();
    const nextCat = overrides.category ?? initialCategory;
    const nextInStock = overrides.inStock ?? initialInStock;
    const nextSort = overrides.sort ?? initialSort;

    if (nextQ) params.set("q", nextQ);
    if (nextCat) params.set("category", nextCat);
    if (nextInStock) params.set("inStock", "1");
    if (nextSort && nextSort !== "newest") params.set("sort", nextSort);

    const qs = params.toString();
    router.push(qs ? `/items?${qs}` : "/items");
  }

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    pushParams({ q });
  }

  const hasFilters = Boolean(
    initialQuery || initialCategory || initialInStock || initialSort !== "newest"
  );

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
      <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by item name, brand, or detail..."
            aria-label="Search catalog items"
            className="w-full min-h-11 rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 focus:bg-white focus:border-slate-900 focus:outline-hidden"
          />
        </div>
        <button
          type="submit"
          className="min-h-11 rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
        >
          Search
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-slate-400 shrink-0 hidden sm:block" />
          <select
            value={initialCategory}
            onChange={(e) => pushParams({ category: e.target.value })}
            aria-label="Filter by category"
            className="w-full min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name} ({cat.itemCount})
              </option>
            ))}
          </select>
        </div>

        <select
          value={initialSort}
          onChange={(e) =>
            pushParams({ sort: e.target.value as PublicSortOption })
          }
          aria-label="Sort items"
          className="w-full min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
        >
          <option value="newest">Sort: Newest first</option>
          <option value="name">Sort: Name (A–Z)</option>
          <option value="price_asc">Sort: Price low to high</option>
        </select>

        <label className="min-h-11 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 cursor-pointer text-sm font-medium text-slate-800">
          <input
            type="checkbox"
            checked={initialInStock}
            onChange={(e) => pushParams({ inStock: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
          />
          Only in stock
        </label>
      </div>

      {hasFilters ? (
        <div className="flex justify-end">
          <Link
            href="/items"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <X className="h-3.5 w-3.5" />
            Clear all filters
          </Link>
        </div>
      ) : null}
    </div>
  );
}
