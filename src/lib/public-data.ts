import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import mongoose from "mongoose";
import { PLACEHOLDER_SETTINGS, type AvailabilityStatus } from "./constants";
import { connectDB } from "./db";
import { escapeRegex } from "./sanitize";
import { Category } from "@/models/Category";
import { Item } from "@/models/Item";
import { Settings } from "@/models/Settings";

export interface PublicSettings {
  shopName: string;
  shopNameHindi: string;
  tagline: string;
  address: string;
  phone: string;
  whatsappNumber: string;
  openingHours: string;
  mapLink: string;
  logoUrl: string;
}

export interface PublicCategory {
  id: string;
  name: string;
  slug: string;
  itemCount: number;
}

export interface PublicItem {
  id: string;
  name: string;
  slug: string;
  category: {
    id: string;
    name: string;
    slug: string;
  } | null;
  brand: string;
  sku: string;
  description: string;
  specifications: Array<{ label: string; value: string }>;
  unit: string;
  price: number | null;
  mrp: number | null;
  priceOnRequest: boolean;
  availability: AvailabilityStatus;
  exactStock: number | null;
  images: string[];
  updatedAt: string;
}

export type PublicSortOption = "newest" | "name" | "price_asc";

const PUBLIC_ITEM_PROJECTION =
  "name slug category brand sku description specifications unit price mrp priceOnRequest stockQuantity availability showExactStock images updatedAt";

function toPublicItem(doc: {
  _id: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  category?:
    | { _id: mongoose.Types.ObjectId; name: string; slug: string }
    | mongoose.Types.ObjectId
    | null;
  brand?: string | null;
  sku?: string | null;
  description?: string | null;
  specifications?: Array<{ label: string; value: string }>;
  unit: string;
  price?: number | null;
  mrp?: number | null;
  priceOnRequest: boolean;
  stockQuantity: number;
  availability: AvailabilityStatus;
  showExactStock: boolean;
  images?: string[];
  updatedAt: Date;
}): PublicItem {
  let serializedCategory: PublicItem["category"] = null;
  if (
    doc.category &&
    typeof doc.category === "object" &&
    "name" in doc.category
  ) {
    serializedCategory = {
      id: String(doc.category._id),
      name: doc.category.name,
      slug: doc.category.slug,
    };
  }

  return {
    id: String(doc._id),
    name: doc.name,
    slug: doc.slug,
    category: serializedCategory,
    brand: doc.brand ?? "",
    sku: doc.sku ?? "",
    description: doc.description ?? "",
    specifications: (doc.specifications ?? []).map((s) => ({
      label: s.label,
      value: s.value,
    })),
    unit: doc.unit,
    price: doc.price ?? null,
    mrp: doc.mrp ?? null,
    priceOnRequest: doc.priceOnRequest,
    availability: doc.availability,
    // Only expose exact stock count when the owner explicitly enabled showExactStock
    exactStock: doc.showExactStock ? doc.stockQuantity : null,
    images: doc.images ?? [],
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export async function getPublicSettings(): Promise<PublicSettings> {
  "use cache";
  cacheTag("settings");
  cacheLife("minutes");

  await connectDB();
  const doc = await Settings.findOne({ singletonKey: "default" }).lean();
  if (!doc) {
    return { ...PLACEHOLDER_SETTINGS };
  }

  return {
    shopName: doc.shopName,
    shopNameHindi: doc.shopNameHindi ?? "",
    tagline: doc.tagline ?? "",
    address: doc.address ?? "",
    phone: doc.phone ?? "",
    whatsappNumber: doc.whatsappNumber ?? "",
    openingHours: doc.openingHours ?? "",
    mapLink: doc.mapLink ?? "",
    logoUrl: doc.logoUrl ?? "",
  };
}

export async function getPublicCategories(): Promise<PublicCategory[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("minutes");

  await connectDB();

  const [categories, counts] = await Promise.all([
    Category.find().sort({ sortOrder: 1, name: 1 }).lean(),
    Item.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
      { $match: { isPublished: true, isArchived: false } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map<string, number>();
  for (const row of counts) {
    if (row._id) countMap.set(String(row._id), row.count);
  }

  return categories.map((cat) => ({
    id: String(cat._id),
    name: cat.name,
    slug: cat.slug,
    itemCount: countMap.get(String(cat._id)) ?? 0,
  }));
}

export async function getFeaturedPublicItems(
  limit = 8
): Promise<PublicItem[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("minutes");

  await connectDB();
  const safeLimit = Math.min(24, Math.max(1, Math.floor(limit)));

  const docs = await Item.find({ isPublished: true, isArchived: false })
    .select(PUBLIC_ITEM_PROJECTION)
    .sort({ createdAt: -1 })
    .limit(safeLimit)
    .populate("category", "name slug")
    .lean();

  return docs.map((doc) => toPublicItem(doc));
}

export interface PublicCatalogParams {
  q?: string;
  categorySlug?: string;
  inStockOnly?: boolean;
  sort?: PublicSortOption;
  page?: number;
  limit?: number;
}

export async function listPublicItems(params: PublicCatalogParams) {
  "use cache";
  cacheTag("catalog");
  cacheLife("minutes");

  await connectDB();

  const page = Math.max(1, Math.floor(params.page ?? 1));
  const limit = Math.min(24, Math.max(1, Math.floor(params.limit ?? 12)));
  const skip = (page - 1) * limit;

  const match: Record<string, unknown> = {
    isPublished: true,
    isArchived: false,
  };

  let activeCategory: PublicCategory | null = null;
  if (params.categorySlug?.trim()) {
    const catDoc = await Category.findOne({
      slug: params.categorySlug.trim().toLowerCase(),
    }).lean();
    if (catDoc) {
      match.category = catDoc._id;
      activeCategory = {
        id: String(catDoc._id),
        name: catDoc.name,
        slug: catDoc.slug,
        itemCount: 0,
      };
    } else {
      return {
        items: [] as PublicItem[],
        total: 0,
        page: 1,
        limit,
        totalPages: 1,
        activeCategory: null,
      };
    }
  }

  if (params.inStockOnly) {
    match.availability = { $in: ["in_stock", "low_stock"] };
  }

  const q = params.q?.trim();
  if (q) {
    const safeRegex = new RegExp(escapeRegex(q), "i");
    match.$or = [
      { name: safeRegex },
      { brand: safeRegex },
      { description: safeRegex },
    ];
  }

  const sortMode: PublicSortOption =
    params.sort === "name" || params.sort === "price_asc"
      ? params.sort
      : "newest";

  if (sortMode === "price_asc") {
    const [rows, total] = await Promise.all([
      Item.aggregate([
        { $match: match },
        {
          $addFields: {
            __missingPrice: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$priceOnRequest", false] },
                    { $ne: ["$price", null] },
                  ],
                },
                0,
                1,
              ],
            },
          },
        },
        { $sort: { __missingPrice: 1, price: 1, name: 1 } },
        { $skip: skip },
        { $limit: limit },
        {
          $lookup: {
            from: "categories",
            localField: "category",
            foreignField: "_id",
            as: "__cat",
          },
        },
        {
          $addFields: {
            category: { $arrayElemAt: ["$__cat", 0] },
          },
        },
        {
          $project: {
            name: 1,
            slug: 1,
            brand: 1,
            sku: 1,
            description: 1,
            specifications: 1,
            unit: 1,
            price: 1,
            mrp: 1,
            priceOnRequest: 1,
            stockQuantity: 1,
            availability: 1,
            showExactStock: 1,
            images: 1,
            updatedAt: 1,
            "category._id": 1,
            "category.name": 1,
            "category.slug": 1,
          },
        },
      ]),
      Item.countDocuments(match),
    ]);

    return {
      items: rows.map((doc) => toPublicItem(doc)),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      activeCategory,
    };
  }

  const sortSpec: Record<string, 1 | -1> =
    sortMode === "name" ? { name: 1 } : { createdAt: -1 };

  const [docs, total] = await Promise.all([
    Item.find(match)
      .select(PUBLIC_ITEM_PROJECTION)
      .sort(sortSpec)
      .skip(skip)
      .limit(limit)
      .populate("category", "name slug")
      .lean(),
    Item.countDocuments(match),
  ]);

  return {
    items: docs.map((doc) => toPublicItem(doc)),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    activeCategory,
  };
}

async function fetchPublicItemBySlug(slug: string): Promise<PublicItem | null> {
  "use cache";
  cacheTag("catalog");
  cacheLife("minutes");

  await connectDB();
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return null;

  const doc = await Item.findOne({
    slug: normalized,
    isPublished: true,
    isArchived: false,
  })
    .select(PUBLIC_ITEM_PROJECTION)
    .populate("category", "name slug")
    .lean();

  return doc ? toPublicItem(doc) : null;
}

export const getPublicItemBySlug = cache(fetchPublicItemBySlug);

export async function getPublishedItemSlugsForSitemap(): Promise<
  Array<{ slug: string; updatedAt: Date }>
> {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");

  await connectDB();
  const docs = await Item.find({ isPublished: true, isArchived: false })
    .select("slug updatedAt")
    .sort({ updatedAt: -1 })
    .limit(5000)
    .lean();

  return docs.map((d) => ({ slug: d.slug, updatedAt: d.updatedAt }));
}
