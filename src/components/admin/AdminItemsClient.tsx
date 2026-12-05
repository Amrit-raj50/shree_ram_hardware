"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArchiveRestore,
  Copy,
  Edit3,
  Package,
  Search,
  Trash2,
} from "lucide-react";
import type { SerializedCategory, SerializedItem } from "@/lib/admin-data";
import { AVAILABILITY_LABELS } from "@/lib/constants";
import { ConfirmDialog } from "./ConfirmDialog";
import { useToast } from "./ToastProvider";

interface AdminItemsClientProps {
  initialItems: SerializedItem[];
  categories: SerializedCategory[];
  total: number;
  page: number;
  totalPages: number;
  initialQuery: string;
  initialCategory: string;
  initialStatus: string;
}

export function AdminItemsClient({
  initialItems,
  categories,
  total,
  page,
  totalPages,
  initialQuery,
  initialCategory,
  initialStatus,
}: AdminItemsClientProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [items, setItems] = useState<SerializedItem[]>(initialItems);
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [confirmTarget, setConfirmTarget] = useState<{
    item: SerializedItem;
    permanent: boolean;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  function buildUrl(overrides: {
    q?: string;
    category?: string;
    status?: string;
    page?: number;
  }) {
    const params = new URLSearchParams();
    const nextQ = overrides.q ?? initialQuery;
    const nextCat = overrides.category ?? initialCategory;
    const nextStatus = overrides.status ?? initialStatus;
    const nextPage = overrides.page ?? 1;

    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextCat) params.set("category", nextCat);
    if (nextStatus && nextStatus !== "all") params.set("status", nextStatus);
    if (nextPage > 1) params.set("page", String(nextPage));

    const qs = params.toString();
    return qs ? `/admin/items?${qs}` : "/admin/items";
  }

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    router.push(buildUrl({ q: searchInput, page: 1 }));
  }

  async function quickPatch(
    itemId: string,
    patch: Record<string, unknown>,
    successMsg: string
  ) {
    setBusyId(itemId);
    try {
      const res = await fetch(`/api/admin/items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        showToast(payload.error ?? "Update failed.", "error");
        return;
      }

      const updated: SerializedItem = payload.data.item;
      if (patch.isArchived === false && initialStatus === "archived") {
        setItems((prev) => prev.filter((it) => it.id !== itemId));
      } else {
        setItems((prev) =>
          prev.map((it) => (it.id === itemId ? updated : it))
        );
      }
      showToast(successMsg);
      router.refresh();
    } catch {
      showToast("Network error while updating item.", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDuplicate(item: SerializedItem) {
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/admin/items/${item.id}/duplicate`, {
        method: "POST",
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        showToast(payload.error ?? "Could not duplicate item.", "error");
        return;
      }
      showToast(`Created unpublished copy of "${item.name}".`);
      router.push(`/admin/items/${payload.data.item.id}/edit`);
      router.refresh();
    } catch {
      showToast("Network error while duplicating item.", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteConfirmed() {
    if (!confirmTarget) return;
    setConfirmBusy(true);
    try {
      const url = confirmTarget.permanent
        ? `/api/admin/items/${confirmTarget.item.id}?permanent=true`
        : `/api/admin/items/${confirmTarget.item.id}`;
      const res = await fetch(url, { method: "DELETE" });
      const payload = await res.json();

      if (!res.ok || !payload.ok) {
        showToast(payload.error ?? "Delete failed.", "error");
        return;
      }

      setItems((prev) => prev.filter((it) => it.id !== confirmTarget.item.id));
      showToast(
        confirmTarget.permanent
          ? `"${confirmTarget.item.name}" permanently deleted.`
          : `"${confirmTarget.item.name}" moved to archive.`
      );
      setConfirmTarget(null);
      router.refresh();
    } catch {
      showToast("Network error while deleting item.", "error");
    } finally {
      setConfirmBusy(false);
    }
  }

  function renderPrice(item: SerializedItem) {
    if (item.priceOnRequest) return "Ask in shop";
    if (item.price === null) return "—";
    return `₹${item.price.toLocaleString("en-IN")}`;
  }

  function statusBadge(availability: SerializedItem["availability"]) {
    if (availability === "in_stock") {
      return "bg-emerald-100 text-emerald-800";
    }
    if (availability === "low_stock") {
      return "bg-amber-100 text-amber-900";
    }
    return "bg-red-100 text-red-800";
  }

  const viewingArchived = initialStatus === "archived";

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by item name, brand, or SKU..."
              className="w-full min-h-11 rounded-xl border border-slate-300 pl-10 pr-4 text-sm text-slate-900 focus:border-slate-900 focus:outline-hidden"
            />
          </div>
          <button
            type="submit"
            className="min-h-11 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Search
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <select
            value={initialCategory}
            onChange={(e) =>
              router.push(buildUrl({ category: e.target.value, page: 1 }))
            }
            aria-label="Filter by category"
            className="min-h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={initialStatus}
            onChange={(e) =>
              router.push(buildUrl({ status: e.target.value, page: 1 }))
            }
            aria-label="Filter by status"
            className="min-h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900"
          >
            <option value="all">All Active Items</option>
            <option value="published">Published Only</option>
            <option value="draft">Unpublished Drafts</option>
            <option value="in_stock">In Stock</option>
            <option value="low_stock">Low Stock</option>
            <option value="out_of_stock">Out of Stock</option>
            <option value="archived">Archived Items</option>
          </select>
        </div>

        <p className="text-xs text-slate-500">
          Showing {items.length} of {total} item{total === 1 ? "" : "s"}
        </p>
      </div>

      {/* Empty state */}
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
          <Package className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="text-lg font-semibold text-slate-900">
            No items match your filter
          </h2>
          <p className="text-sm text-slate-500">
            {viewingArchived
              ? "There are no archived items."
              : "Try clearing filters or add a new item."}
          </p>
          <div className="pt-1 flex justify-center gap-2">
            {(initialQuery || initialCategory || initialStatus !== "all") && (
              <Link
                href="/admin/items"
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reset Filters
              </Link>
            )}
            <Link
              href="/admin/items/new"
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Add Item
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {items.map((item) => {
              const isBusy = busyId === item.id;
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
                >
                  <div className="flex gap-3">
                    <div className="h-16 w-16 rounded-xl bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                      {item.images[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.images[0]}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package className="h-6 w-6 text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900 truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.category?.name ?? "Uncategorized"} ·{" "}
                        {renderPrice(item)} / {item.unit}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusBadge(
                            item.availability
                          )}`}
                        >
                          {AVAILABILITY_LABELS[item.availability]} (
                          {item.stockQuantity})
                        </span>
                        {!viewingArchived && (
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              item.isPublished
                                ? "bg-sky-100 text-sky-800"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {item.isPublished ? "Published" : "Draft"}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {!viewingArchived ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy || item.stockQuantity <= 0}
                          onClick={() =>
                            void quickPatch(
                              item.id,
                              { stockQuantity: Math.max(0, item.stockQuantity - 1) },
                              "Stock updated."
                            )
                          }
                          className="h-9 w-9 rounded-lg border border-slate-300 font-bold text-slate-800 disabled:opacity-40"
                          aria-label="Decrease stock"
                        >
                          -
                        </button>
                        <span className="min-w-8 text-center text-sm font-semibold">
                          {item.stockQuantity}
                        </span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void quickPatch(
                              item.id,
                              { stockQuantity: item.stockQuantity + 1 },
                              "Stock updated."
                            )
                          }
                          className="h-9 w-9 rounded-lg border border-slate-300 font-bold text-slate-800 disabled:opacity-40"
                          aria-label="Increase stock"
                        >
                          +
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void quickPatch(
                              item.id,
                              { isPublished: !item.isPublished },
                              item.isPublished
                                ? "Moved to drafts."
                                : "Published to website."
                            )
                          }
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                        >
                          {item.isPublished ? "Unpublish" : "Publish"}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void quickPatch(
                              item.id,
                              { forceOutOfStock: !item.forceOutOfStock },
                              item.forceOutOfStock
                                ? "Removed out-of-stock override."
                                : "Marked out of stock."
                            )
                          }
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                        >
                          {item.forceOutOfStock ? "Allow Stock" : "Mark OOS"}
                        </button>
                      </div>
                    </div>
                  ) : null}

                  <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    {!viewingArchived ? (
                      <>
                        <Link
                          href={`/admin/items/${item.id}/edit`}
                          className="flex-1 min-h-10 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </Link>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDuplicate(item)}
                          className="min-h-10 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-700"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            setConfirmTarget({ item, permanent: false })
                          }
                          className="min-h-10 inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 px-3 text-xs font-semibold text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Archive
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void quickPatch(
                              item.id,
                              { isArchived: false },
                              `"${item.name}" restored as draft.`
                            )
                          }
                          className="flex-1 min-h-10 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white"
                        >
                          <ArchiveRestore className="h-4 w-4" />
                          Restore
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            setConfirmTarget({ item, permanent: true })
                          }
                          className="min-h-10 inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3 text-xs font-semibold text-white"
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete Permanently
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Published</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => {
                  const isBusy = busyId === item.id;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 rounded-lg bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                            {item.images[0] ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.images[0]}
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="h-5 w-5 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate max-w-xs">
                              {item.name}
                            </p>
                            {(item.brand || item.sku) && (
                              <p className="text-xs text-slate-500">
                                {[item.brand, item.sku].filter(Boolean).join(" · ")}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {item.category?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-slate-900 font-medium">
                        {renderPrice(item)}
                        <span className="text-xs text-slate-500">
                          {" "}
                          / {item.unit}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {!viewingArchived ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={isBusy || item.stockQuantity <= 0}
                              onClick={() =>
                                void quickPatch(
                                  item.id,
                                  {
                                    stockQuantity: Math.max(
                                      0,
                                      item.stockQuantity - 1
                                    ),
                                  },
                                  "Stock updated."
                                )
                              }
                              className="h-7 w-7 rounded-md border border-slate-300 text-xs font-bold hover:bg-slate-100 disabled:opacity-40"
                              aria-label="Decrease stock"
                            >
                              -
                            </button>
                            <span className="min-w-8 text-center font-semibold">
                              {item.stockQuantity}
                            </span>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void quickPatch(
                                  item.id,
                                  { stockQuantity: item.stockQuantity + 1 },
                                  "Stock updated."
                                )
                              }
                              className="h-7 w-7 rounded-md border border-slate-300 text-xs font-bold hover:bg-slate-100 disabled:opacity-40"
                              aria-label="Increase stock"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <span>{item.stockQuantity}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadge(
                              item.availability
                            )}`}
                          >
                            {AVAILABILITY_LABELS[item.availability]}
                          </span>
                          {!viewingArchived && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void quickPatch(
                                  item.id,
                                  { forceOutOfStock: !item.forceOutOfStock },
                                  item.forceOutOfStock
                                    ? "Out-of-stock override cleared."
                                    : "Forced out of stock."
                                )
                              }
                              className="text-[11px] font-medium text-slate-500 underline hover:text-slate-900"
                            >
                              {item.forceOutOfStock
                                ? "Clear OOS override"
                                : "Force out of stock"}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {!viewingArchived ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void quickPatch(
                                item.id,
                                { isPublished: !item.isPublished },
                                item.isPublished
                                  ? "Item unpublished."
                                  : "Item published."
                              )
                            }
                            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                              item.isPublished
                                ? "bg-sky-100 text-sky-900 hover:bg-sky-200"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            }`}
                          >
                            {item.isPublished ? "Published" : "Draft"}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-500">Archived</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {!viewingArchived ? (
                            <>
                              <Link
                                href={`/admin/items/${item.id}/edit`}
                                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                Edit
                              </Link>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleDuplicate(item)}
                                className="rounded-lg border border-slate-300 p-1.5 text-slate-600 hover:bg-slate-100"
                                title="Duplicate as draft"
                                aria-label={`Duplicate ${item.name}`}
                              >
                                <Copy className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  setConfirmTarget({ item, permanent: false })
                                }
                                className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                                title="Archive item"
                                aria-label={`Archive ${item.name}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void quickPatch(
                                    item.id,
                                    { isArchived: false },
                                    `"${item.name}" restored as draft.`
                                  )
                                }
                                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                Restore
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  setConfirmTarget({ item, permanent: true })
                                }
                                className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                              >
                                Delete Permanently
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3">
          <span className="text-sm text-slate-600">
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <Link
              href={buildUrl({ page: Math.max(1, page - 1) })}
              aria-disabled={page <= 1}
              className={`rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold ${
                page <= 1
                  ? "pointer-events-none opacity-40"
                  : "hover:bg-slate-50"
              }`}
            >
              Previous
            </Link>
            <Link
              href={buildUrl({ page: Math.min(totalPages, page + 1) })}
              aria-disabled={page >= totalPages}
              className={`rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold ${
                page >= totalPages
                  ? "pointer-events-none opacity-40"
                  : "hover:bg-slate-50"
              }`}
            >
              Next
            </Link>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={
          confirmTarget?.permanent
            ? `Permanently delete "${confirmTarget.item.name}"?`
            : `Archive "${confirmTarget?.item.name}"?`
        }
        description={
          confirmTarget?.permanent
            ? "This cannot be undone. The item and any unshared uploaded images will be removed permanently."
            : "This hides the item from customers and moves it to the Archive view. You can restore it anytime."
        }
        confirmLabel={
          confirmTarget?.permanent ? "Delete Permanently" : "Archive Item"
        }
        busy={confirmBusy}
        onConfirm={() => void handleDeleteConfirmed()}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}
