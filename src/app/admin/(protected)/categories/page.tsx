import { Suspense } from "react";
import type { Metadata } from "next";
import { CategoriesClient } from "@/components/admin/CategoriesClient";
import { listAdminCategories } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Categories",
};

async function CategoriesContent() {
  await requireAdminPage();
  const categories = await listAdminCategories();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Categories</h1>
        <p className="text-sm text-slate-600">
          Add, rename, reorder, or safely remove product categories.
        </p>
      </div>
      <CategoriesClient initialCategories={categories} />
    </div>
  );
}

export default function AdminCategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          Loading categories...
        </div>
      }
    >
      <CategoriesContent />
    </Suspense>
  );
}
