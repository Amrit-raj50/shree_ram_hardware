"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, Plus, Save, Trash2 } from "lucide-react";
import type { SerializedCategory, SerializedItem } from "@/lib/admin-data";
import { computeAvailability } from "@/lib/availability";
import { AVAILABILITY_LABELS, ITEM_UNITS } from "@/lib/constants";
import { itemSchema } from "@/lib/validators/item";
import { ImageUploader } from "./ImageUploader";
import { useToast } from "./ToastProvider";

interface ItemFormProps {
  mode: "create" | "edit";
  categories: SerializedCategory[];
  initialItem?: SerializedItem;
}

interface SpecRow {
  label: string;
  value: string;
}

export function ItemForm({ mode, categories, initialItem }: ItemFormProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [name, setName] = useState(initialItem?.name ?? "");
  const [category, setCategory] = useState(
    initialItem?.category?.id ?? categories[0]?.id ?? ""
  );
  const [brand, setBrand] = useState(initialItem?.brand ?? "");
  const [sku, setSku] = useState(initialItem?.sku ?? "");
  const [description, setDescription] = useState(initialItem?.description ?? "");
  const [unit, setUnit] = useState(initialItem?.unit ?? "piece");

  const [priceOnRequest, setPriceOnRequest] = useState(
    initialItem?.priceOnRequest ?? false
  );
  const [price, setPrice] = useState(
    initialItem?.price !== null && initialItem?.price !== undefined
      ? String(initialItem.price)
      : ""
  );
  const [mrp, setMrp] = useState(
    initialItem?.mrp !== null && initialItem?.mrp !== undefined
      ? String(initialItem.mrp)
      : ""
  );

  const [stockQuantity, setStockQuantity] = useState(
    String(initialItem?.stockQuantity ?? 10)
  );
  const [lowStockThreshold, setLowStockThreshold] = useState(
    String(initialItem?.lowStockThreshold ?? 5)
  );
  const [forceOutOfStock, setForceOutOfStock] = useState(
    initialItem?.forceOutOfStock ?? false
  );
  const [showExactStock, setShowExactStock] = useState(
    initialItem?.showExactStock ?? false
  );

  const [images, setImages] = useState<string[]>(initialItem?.images ?? []);
  const [specifications, setSpecifications] = useState<SpecRow[]>(
    initialItem?.specifications ?? []
  );
  const [isPublished, setIsPublished] = useState(
    initialItem?.isPublished ?? false
  );

  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});
  const [saving, setSaving] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    function onBeforeUnload(e: BeforeUnloadEvent) {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const liveAvailability = useMemo(() => {
    const qty = Math.max(0, Number.parseInt(stockQuantity || "0", 10) || 0);
    const threshold = Math.max(
      0,
      Number.parseInt(lowStockThreshold || "0", 10) || 0
    );
    return computeAvailability({
      stockQuantity: qty,
      lowStockThreshold: threshold,
      forceOutOfStock,
    });
  }, [stockQuantity, lowStockThreshold, forceOutOfStock]);

  function markDirty() {
    if (!dirty) setDirty(true);
  }

  function resetForAnother() {
    setName("");
    setBrand("");
    setSku("");
    setDescription("");
    setPrice("");
    setMrp("");
    setPriceOnRequest(false);
    setStockQuantity("10");
    setForceOutOfStock(false);
    setShowExactStock(false);
    setImages([]);
    setSpecifications([]);
    setIsPublished(false);
    setFieldErrors({});
    setDirty(false);
  }

  async function submitForm(addAnother: boolean) {
    setFieldErrors({});

    const cleanedSpecs = specifications
      .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
      .filter((s) => s.label.length > 0 || s.value.length > 0);

    const candidate = {
      name,
      category,
      brand,
      sku,
      description,
      specifications: cleanedSpecs,
      unit,
      price: priceOnRequest ? null : price === "" ? null : Number(price),
      mrp: priceOnRequest ? null : mrp === "" ? null : Number(mrp),
      priceOnRequest,
      stockQuantity: Number(stockQuantity),
      lowStockThreshold: Number(lowStockThreshold),
      forceOutOfStock,
      showExactStock,
      images,
      isPublished,
    };

    const parsed = itemSchema.safeParse(candidate);
    if (!parsed.success) {
      const flat = parsed.error.flatten();
      setFieldErrors(flat.fieldErrors);
      showToast("Please fix the highlighted fields before saving.", "error");
      return;
    }

    setSaving(true);
    try {
      const url =
        mode === "create"
          ? "/api/admin/items"
          : `/api/admin/items/${initialItem?.id}`;
      const method = mode === "create" ? "POST" : "PUT";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload = await res.json();

      if (!res.ok || !payload.ok) {
        if (payload.fieldErrors) {
          setFieldErrors(payload.fieldErrors);
        }
        showToast(payload.error ?? "Could not save item.", "error");
        return;
      }

      setDirty(false);
      showToast(
        mode === "create"
          ? "Item created successfully."
          : "Item updated successfully."
      );

      if (mode === "create" && addAnother) {
        resetForAnother();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        router.push("/admin/items");
        router.refresh();
      }
    } catch {
      showToast("Network error while saving item.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await submitForm(false);
  }

  async function handleDuplicate() {
    if (!initialItem) return;
    setDuplicating(true);
    try {
      const res = await fetch(`/api/admin/items/${initialItem.id}/duplicate`, {
        method: "POST",
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        showToast(payload.error ?? "Failed to duplicate item.", "error");
        return;
      }
      setDirty(false);
      showToast("Duplicated as an unpublished draft.");
      router.push(`/admin/items/${payload.data.item.id}/edit`);
      router.refresh();
    } catch {
      showToast("Network error while duplicating item.", "error");
    } finally {
      setDuplicating(false);
    }
  }

  const badgeTone =
    liveAvailability === "in_stock"
      ? "bg-emerald-100 text-emerald-800"
      : liveAvailability === "low_stock"
      ? "bg-amber-100 text-amber-900"
      : "bg-red-100 text-red-800";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {categories.length === 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          No categories found yet.{" "}
          <Link href="/admin/categories" className="font-semibold underline">
            Create a category first
          </Link>{" "}
          before adding items.
        </div>
      )}

      {/* 1. Basic Info */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">1. Basic Info</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2 space-y-1.5">
            <label className="block text-sm font-semibold text-slate-800">
              Item Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                markDirty();
              }}
              placeholder="e.g. Heavy Duty Brass Door Hinge 4 Inch"
              className="w-full min-h-12 rounded-xl border border-slate-300 px-4 py-2.5 text-base text-slate-900 focus:border-slate-900 focus:outline-hidden"
            />
            {fieldErrors.name?.[0] && (
              <p className="text-xs font-medium text-red-600">
                {fieldErrors.name[0]}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-800">
              Category *
            </label>
            <select
              required
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                markDirty();
              }}
              className="w-full min-h-12 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base text-slate-900 focus:border-slate-900 focus:outline-hidden"
            >
              <option value="" disabled>
                Select category
              </option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            {fieldErrors.category?.[0] && (
              <p className="text-xs font-medium text-red-600">
                {fieldErrors.category[0]}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-800">
              Selling Unit *
            </label>
            <select
              value={unit}
              onChange={(e) => {
                setUnit(e.target.value);
                markDirty();
              }}
              className="w-full min-h-12 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base text-slate-900 focus:border-slate-900 focus:outline-hidden"
            >
              {ITEM_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-800">
              Brand (optional)
            </label>
            <input
              type="text"
              value={brand}
              onChange={(e) => {
                setBrand(e.target.value);
                markDirty();
              }}
              placeholder="e.g. Taparia, Bosch, Asian Paints"
              className="w-full min-h-12 rounded-xl border border-slate-300 px-4 py-2.5 text-base text-slate-900 focus:border-slate-900 focus:outline-hidden"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-800">
              SKU / Item Code (optional)
            </label>
            <input
              type="text"
              value={sku}
              onChange={(e) => {
                setSku(e.target.value);
                markDirty();
              }}
              placeholder="e.g. SRH-1042"
              className="w-full min-h-12 rounded-xl border border-slate-300 px-4 py-2.5 text-base text-slate-900 focus:border-slate-900 focus:outline-hidden"
            />
            <p className="text-xs text-slate-500">
              Must be unique if entered. Leave blank if not used.
            </p>
            {fieldErrors.sku?.[0] && (
              <p className="text-xs font-medium text-red-600">
                {fieldErrors.sku[0]}
              </p>
            )}
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label className="block text-sm font-semibold text-slate-800">
              Description (optional)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                markDirty();
              }}
              placeholder="Short details about usage, quality, or compatibility"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-slate-900 focus:outline-hidden"
            />
          </div>
        </div>
      </section>

      {/* 2. Price */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">2. Price (INR)</h2>

        <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 cursor-pointer">
          <input
            type="checkbox"
            checked={priceOnRequest}
            onChange={(e) => {
              setPriceOnRequest(e.target.checked);
              markDirty();
            }}
            className="mt-1 h-5 w-5 rounded border-slate-300 accent-slate-900"
          />
          <div>
            <span className="block text-sm font-semibold text-slate-900">
              Price on request (show &ldquo;Ask in shop&rdquo;)
            </span>
            <span className="block text-xs text-slate-500">
              Use this for items whose price changes frequently or depends on size/grade.
            </span>
          </div>
        </label>

        {!priceOnRequest && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-800">
                Selling Price (₹)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  markDirty();
                }}
                placeholder="e.g. 250"
                className="w-full min-h-12 rounded-xl border border-slate-300 px-4 py-2.5 text-base text-slate-900 focus:border-slate-900 focus:outline-hidden"
              />
              {fieldErrors.price?.[0] && (
                <p className="text-xs font-medium text-red-600">
                  {fieldErrors.price[0]}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-800">
                MRP (₹, optional)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={mrp}
                onChange={(e) => {
                  setMrp(e.target.value);
                  markDirty();
                }}
                placeholder="e.g. 300"
                className="w-full min-h-12 rounded-xl border border-slate-300 px-4 py-2.5 text-base text-slate-900 focus:border-slate-900 focus:outline-hidden"
              />
              {fieldErrors.mrp?.[0] && (
                <p className="text-xs font-medium text-red-600">
                  {fieldErrors.mrp[0]}
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 3. Stock & Availability */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">
            3. Stock &amp; Availability
          </h2>
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${badgeTone}`}
          >
            Customer sees: {AVAILABILITY_LABELS[liveAvailability]}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-800">
              Current Stock Quantity *
            </label>
            <input
              type="number"
              min="0"
              step="1"
              required
              value={stockQuantity}
              onChange={(e) => {
                setStockQuantity(e.target.value);
                markDirty();
              }}
              className="w-full min-h-12 rounded-xl border border-slate-300 px-4 py-2.5 text-base text-slate-900 focus:border-slate-900 focus:outline-hidden"
            />
            {fieldErrors.stockQuantity?.[0] && (
              <p className="text-xs font-medium text-red-600">
                {fieldErrors.stockQuantity[0]}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-800">
              Low Stock Warning Threshold *
            </label>
            <input
              type="number"
              min="0"
              step="1"
              required
              value={lowStockThreshold}
              onChange={(e) => {
                setLowStockThreshold(e.target.value);
                markDirty();
              }}
              className="w-full min-h-12 rounded-xl border border-slate-300 px-4 py-2.5 text-base text-slate-900 focus:border-slate-900 focus:outline-hidden"
            />
            <p className="text-xs text-slate-500">
              Shows &ldquo;Low stock&rdquo; when quantity is at or below this number.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={forceOutOfStock}
              onChange={(e) => {
                setForceOutOfStock(e.target.checked);
                markDirty();
              }}
              className="mt-1 h-5 w-5 rounded border-slate-300 accent-red-600"
            />
            <div>
              <span className="block text-sm font-semibold text-slate-900">
                Force Out of Stock
              </span>
              <span className="block text-xs text-slate-500">
                Temporarily mark unavailable even if quantity is above zero.
              </span>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={showExactStock}
              onChange={(e) => {
                setShowExactStock(e.target.checked);
                markDirty();
              }}
              className="mt-1 h-5 w-5 rounded border-slate-300 accent-slate-900"
            />
            <div>
              <span className="block text-sm font-semibold text-slate-900">
                Show Exact Stock Count
              </span>
              <span className="block text-xs text-slate-500">
                By default customers only see &ldquo;In stock / Low stock / Out of stock&rdquo;.
              </span>
            </div>
          </label>
        </div>
      </section>

      {/* 4. Images */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-bold text-slate-900 mb-3">4. Images</h2>
        <ImageUploader
          images={images}
          onChange={(next) => {
            setImages(next);
            markDirty();
          }}
          maxImages={4}
          kind="item"
        />
      </section>

      {/* 5. Specifications */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              5. Specifications
            </h2>
            <p className="text-xs text-slate-500">
              Optional attributes like Size, Material, Grade, or Wattage.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSpecifications((prev) => [...prev, { label: "", value: "" }]);
              markDirty();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Plus className="h-4 w-4" />
            Add Spec
          </button>
        </div>

        {specifications.length === 0 ? (
          <p className="text-sm text-slate-500">No specifications added yet.</p>
        ) : (
          <div className="space-y-3">
            {specifications.map((spec, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 items-center"
              >
                <input
                  type="text"
                  value={spec.label}
                  onChange={(e) => {
                    const next = [...specifications];
                    next[idx] = { ...next[idx], label: e.target.value };
                    setSpecifications(next);
                    markDirty();
                  }}
                  placeholder="Label (e.g. Size)"
                  className="min-h-11 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
                />
                <input
                  type="text"
                  value={spec.value}
                  onChange={(e) => {
                    const next = [...specifications];
                    next[idx] = { ...next[idx], value: e.target.value };
                    setSpecifications(next);
                    markDirty();
                  }}
                  placeholder="Value (e.g. 4 inch / Stainless Steel)"
                  className="min-h-11 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSpecifications((prev) =>
                      prev.filter((_, i) => i !== idx)
                    );
                    markDirty();
                  }}
                  className="min-h-11 rounded-xl border border-red-200 px-3 py-2 text-red-600 hover:bg-red-50 flex items-center justify-center"
                  aria-label="Remove specification"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 6. Visibility */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3">
        <h2 className="text-lg font-bold text-slate-900">6. Visibility</h2>
        <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 cursor-pointer">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => {
              setIsPublished(e.target.checked);
              markDirty();
            }}
            className="mt-1 h-5 w-5 rounded border-slate-300 accent-emerald-600"
          />
          <div>
            <span className="block text-sm font-semibold text-slate-900">
              Publish on website
            </span>
            <span className="block text-xs text-slate-500">
              Only published items are visible to customers. Leave unchecked to save as a draft.
            </span>
          </div>
        </label>
      </section>

      {/* Actions */}
      <div className="sticky bottom-3 z-20 rounded-2xl border border-slate-200 bg-white/95 backdrop-blur p-4 shadow-lg flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link
            href="/admin/items"
            className="min-h-11 inline-flex items-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Items
          </Link>
          {mode === "edit" && initialItem && (
            <button
              type="button"
              onClick={handleDuplicate}
              disabled={duplicating || saving}
              className="min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Copy className="h-4 w-4" />
              {duplicating ? "Copying..." : "Duplicate"}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === "create" && (
            <button
              type="button"
              disabled={saving || categories.length === 0}
              onClick={() => void submitForm(true)}
              className="min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-slate-900 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-100 disabled:opacity-50"
            >
              Save &amp; Add Another
            </button>
          )}
          <button
            type="submit"
            disabled={saving || categories.length === 0}
            className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : mode === "create" ? "Save Item" : "Save Changes"}
          </button>
        </div>
      </div>
    </form>
  );
}
