"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { SerializedCategory } from "@/lib/admin-data";
import { ConfirmDialog } from "./ConfirmDialog";
import { useToast } from "./ToastProvider";

export function CategoriesClient({
  initialCategories,
}: {
  initialCategories: SerializedCategory[];
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [categories, setCategories] =
    useState<SerializedCategory[]>(initialCategories);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<SerializedCategory | null>(
    null
  );
  const [moveToId, setMoveToId] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), sortOrder: 0 }),
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        showToast(payload.error ?? "Failed to add category.", "error");
        return;
      }
      setCategories((prev) => [...prev, payload.data.category]);
      setNewName("");
      showToast("Category added.");
      router.refresh();
    } catch {
      showToast("Network error while creating category.", "error");
    } finally {
      setCreating(false);
    }
  }

  async function handleRename(cat: SerializedCategory) {
    const trimmed = editingName.trim();
    if (!trimmed) return;
    setBusyId(cat.id);
    try {
      const res = await fetch(`/api/admin/categories/${cat.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed, sortOrder: cat.sortOrder }),
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        showToast(payload.error ?? "Failed to rename category.", "error");
        return;
      }
      setCategories((prev) =>
        prev.map((c) => (c.id === cat.id ? payload.data.category : c))
      );
      setEditingId(null);
      showToast("Category renamed.");
      router.refresh();
    } catch {
      showToast("Network error while renaming category.", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= categories.length) return;

    const reordered = [...categories];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);

    const updatedWithOrder = reordered.map((c, idx) => ({
      ...c,
      sortOrder: idx + 1,
    }));
    setCategories(updatedWithOrder);

    try {
      const res = await fetch("/api/admin/categories/reorder", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderedIds: updatedWithOrder.map((c) => c.id),
        }),
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        showToast(payload.error ?? "Could not save order.", "error");
        setCategories(categories);
        return;
      }
      showToast("Category order updated.");
      router.refresh();
    } catch {
      showToast("Network error while reordering.", "error");
      setCategories(categories);
    }
  }

  function openDeleteDialog(cat: SerializedCategory) {
    const others = categories.filter((c) => c.id !== cat.id);
    setMoveToId(others[0]?.id ?? "");
    setDeleteTarget(cat);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    if (deleteTarget.itemCount > 0 && !moveToId) {
      showToast(
        "Create another category first so items can be moved before deleting.",
        "error"
      );
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/categories/${deleteTarget.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          deleteTarget.itemCount > 0 ? { moveToCategoryId: moveToId } : {}
        ),
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        showToast(payload.error ?? "Failed to delete category.", "error");
        return;
      }

      setCategories((prev) => {
        const remaining = prev.filter((c) => c.id !== deleteTarget.id);
        if (deleteTarget.itemCount > 0 && moveToId) {
          return remaining.map((c) =>
            c.id === moveToId
              ? { ...c, itemCount: c.itemCount + deleteTarget.itemCount }
              : c
          );
        }
        return remaining;
      });
      showToast(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      router.refresh();
    } catch {
      showToast("Network error while deleting category.", "error");
    } finally {
      setDeleting(false);
    }
  }

  const otherCategoriesForDelete = deleteTarget
    ? categories.filter((c) => c.id !== deleteTarget.id)
    : [];

  return (
    <div className="space-y-6">
      {/* Add Category */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          required
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New category name (e.g. Fasteners & Screws)"
          className="flex-1 min-h-12 rounded-xl border border-slate-300 px-4 text-base text-slate-900 focus:border-slate-900 focus:outline-hidden"
        />
        <button
          type="submit"
          disabled={creating}
          className="min-h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          {creating ? "Adding..." : "Add Category"}
        </button>
      </form>

      {/* Categories List */}
      {categories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No categories yet. Add your first hardware category above.
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
          {categories.map((cat, idx) => {
            const isEditing = editingId === cat.id;
            const isBusy = busyId === cat.id;
            return (
              <div
                key={cat.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex-1 min-w-0">
                  {isEditing ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="flex-1 min-h-10 rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                      />
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleRename(cat)}
                        className="rounded-lg bg-emerald-600 p-2 text-white hover:bg-emerald-700"
                        aria-label="Save category name"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-100"
                        aria-label="Cancel rename"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div>
                      <p className="font-semibold text-slate-900">{cat.name}</p>
                      <p className="text-xs text-slate-500">
                        {cat.itemCount} active item{cat.itemCount === 1 ? "" : "s"} ·
                        slug: {cat.slug}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void handleMove(idx, -1)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                    aria-label={`Move ${cat.name} up`}
                    title="Move up"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === categories.length - 1}
                    onClick={() => void handleMove(idx, 1)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                    aria-label={`Move ${cat.name} down`}
                    title="Move down"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(cat.id);
                      setEditingName(cat.name);
                    }}
                    className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100"
                    aria-label={`Rename ${cat.name}`}
                    title="Rename"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openDeleteDialog(cat)}
                    className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                    aria-label={`Delete ${cat.name}`}
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete category "${deleteTarget?.name ?? ""}"?`}
        description={
          deleteTarget && deleteTarget.itemCount > 0
            ? `This category still has ${deleteTarget.itemCount} active item(s). Choose which category to move them into before deleting.`
            : "This category has no items and will be deleted permanently."
        }
        confirmLabel={
          deleteTarget && deleteTarget.itemCount > 0
            ? "Move Items & Delete"
            : "Delete Category"
        }
        busy={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      >
        {deleteTarget && deleteTarget.itemCount > 0 && (
          <div className="space-y-1.5">
            {otherCategoriesForDelete.length > 0 ? (
              <>
                <label className="block text-xs font-semibold text-slate-700">
                  Move items to:
                </label>
                <select
                  value={moveToId}
                  onChange={(e) => setMoveToId(e.target.value)}
                  className="w-full min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
                >
                  {otherCategoriesForDelete.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <p className="text-xs font-medium text-red-700">
                You cannot delete the only category while items still use it.
                Create another category first.
              </p>
            )}
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
