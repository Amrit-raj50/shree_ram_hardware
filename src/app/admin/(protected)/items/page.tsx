import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { PlusCircle } from "lucide-react";
import { AdminItemsClient } from "@/components/admin/AdminItemsClient";
import { listAdminCategories, listAdminItems } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Items",
};

interface ItemsSearchParams {
  q?: string;
  category?: string;
  status?: string;
  page?: string;
}

async function ItemsListContent({
  searchParams,
}: {
  searchParams: Promise<ItemsSearchParams>;
}) {
  await requireAdminPage();
  const sp = await searchParams;
  const q = sp.q ?? "";
  const category = sp.category ?? "";
  const status = sp.status ?? "all";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const [result, categories] = await Promise.all([
    listAdminItems({ q, category, status, page, limit: 20 }),
    listAdminCategories(),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Items</h1>
          <p className="text-sm text-slate-600">
            Manage prices, stock levels, photos, and visibility.
          </p>
        </div>
        <Link
          href="/admin/items/new"
          className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <PlusCircle className="h-4 w-4" />
          Add Item
        </Link>
      </div>

      <AdminItemsClient
        key={`${q}|${category}|${status}|${result.page}`}
        initialItems={result.items}
        categories={categories}
        total={result.total}
        page={result.page}
        totalPages={result.totalPages}
        initialQuery={q}
        initialCategory={category}
        initialStatus={status}
      />
    </div>
  );
}

export default function AdminItemsPage({
  searchParams,
}: {
  searchParams: Promise<ItemsSearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          Loading items...
        </div>
      }
    >
      <ItemsListContent searchParams={searchParams} />
    </Suspense>
  );
}
