import { Suspense } from "react";
import type { Metadata } from "next";
import { ItemForm } from "@/components/admin/ItemForm";
import { listAdminCategories } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Add Item",
};

async function NewItemContent() {
  await requireAdminPage();
  const categories = await listAdminCategories();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Add New Item</h1>
        <p className="text-sm text-slate-600">
          Fill in the details below and choose whether to publish immediately or
          save as a draft.
        </p>
      </div>
      <ItemForm mode="create" categories={categories} />
    </div>
  );
}

export default function AdminNewItemPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          Loading item form...
        </div>
      }
    >
      <NewItemContent />
    </Suspense>
  );
}
