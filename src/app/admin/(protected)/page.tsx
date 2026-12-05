import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { AlertTriangle, FolderTree, Package, PlusCircle, Settings } from "lucide-react";
import { getAdminDashboardStats } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/auth";
import { AVAILABILITY_LABELS } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Dashboard",
};

async function DashboardContent() {
  await requireAdminPage();
  const stats = await getAdminDashboardStats();

  const cards = [
    {
      label: "Total Active Items",
      value: stats.totalActive,
      href: "/admin/items",
      tone: "border-slate-200 bg-white text-slate-900",
    },
    {
      label: "Published on Site",
      value: stats.published,
      href: "/admin/items?status=published",
      tone: "border-sky-200 bg-sky-50 text-sky-950",
    },
    {
      label: "Low Stock",
      value: stats.lowStock,
      href: "/admin/items?status=low_stock",
      tone: "border-amber-200 bg-amber-50 text-amber-950",
    },
    {
      label: "Out of Stock",
      value: stats.outOfStock,
      href: "/admin/items?status=out_of_stock",
      tone: "border-red-200 bg-red-50 text-red-950",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-600">
            Quick overview of your shop inventory.
          </p>
        </div>
        <Link
          href="/admin/items/new"
          className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <PlusCircle className="h-4 w-4" />
          Add New Item
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className={`rounded-2xl border p-4 sm:p-5 transition-shadow hover:shadow-sm ${card.tone}`}
          >
            <p className="text-xs font-semibold uppercase tracking-wide opacity-75">
              {card.label}
            </p>
            <p className="mt-2 text-3xl font-bold">{card.value}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              <h2 className="text-lg font-bold text-slate-900">
                Needs Attention
              </h2>
            </div>
            <Link
              href="/admin/items?status=low_stock"
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline"
            >
              View all
            </Link>
          </div>

          {stats.attentionItems.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              All active items are well stocked right now.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {stats.attentionItems.map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.category?.name ?? "Uncategorized"} · Qty:{" "}
                      {item.stockQuantity} {item.unit}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        item.availability === "out_of_stock"
                          ? "bg-red-100 text-red-800"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {AVAILABILITY_LABELS[item.availability]}
                    </span>
                    <Link
                      href={`/admin/items/${item.id}/edit`}
                      className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Edit
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="text-lg font-bold text-slate-900">Quick Shortcuts</h2>
          <div className="space-y-2">
            <Link
              href="/admin/items"
              className="flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Package className="h-5 w-5 text-slate-600" />
              Browse &amp; Edit Items ({stats.totalActive})
            </Link>
            <Link
              href="/admin/items?status=archived"
              className="flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Package className="h-5 w-5 text-slate-400" />
              Archived Items ({stats.archived})
            </Link>
            <Link
              href="/admin/categories"
              className="flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <FolderTree className="h-5 w-5 text-slate-600" />
              Manage Categories
            </Link>
            <Link
              href="/admin/settings"
              className="flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Settings className="h-5 w-5 text-slate-600" />
              Update Shop Details &amp; Logo
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          Loading dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
