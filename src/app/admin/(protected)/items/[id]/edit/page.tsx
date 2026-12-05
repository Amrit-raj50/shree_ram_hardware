import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ItemForm } from "@/components/admin/ItemForm";
import { getAdminItemById, listAdminCategories } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Edit Item",
};

async function EditItemContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage();
  const { id } = await params;

  const [item, categories] = await Promise.all([
    getAdminItemById(id),
    listAdminCategories(),
  ]);

  if (!item) {
    notFound();
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Edit: {item.name}
        </h1>
        <p className="text-sm text-slate-600">
          Slug: <span className="font-mono">{item.slug}</span>
        </p>
      </div>
      <ItemForm mode="edit" categories={categories} initialItem={item} />
    </div>
  );
}

export default function AdminEditItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          Loading item...
        </div>
      }
    >
      <EditItemContent params={params} />
    </Suspense>
  );
}
