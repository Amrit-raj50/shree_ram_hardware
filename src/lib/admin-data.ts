import mongoose from "mongoose";
import { PLACEHOLDER_SETTINGS } from "./constants";
import { connectDB } from "./db";
import { escapeRegex } from "./sanitize";
import { Category } from "@/models/Category";
import { Item } from "@/models/Item";
import { Settings } from "@/models/Settings";

export interface SerializedCategory {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  itemCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SerializedItem {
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
  stockQuantity: number;
  lowStockThreshold: number;
  forceOutOfStock: boolean;
  availability: "in_stock" | "low_stock" | "out_of_stock";
  showExactStock: boolean;
  images: string[];
  isPublished: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SerializedSettings {
  shopName: string;
  shopNameHindi: string;
  tagline: string;
  address: string;
  phone: string;
  whatsappNumber: string;
  openingHours: string;
  mapLink: string;
  logoUrl: string;
  updatedAt: string;
}

export interface AdminDashboardStats {
  totalActive: number;
  published: number;
  lowStock: number;
  outOfStock: number;
  archived: number;
  attentionItems: SerializedItem[];
}

function serializeItem(doc: {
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
  lowStockThreshold: number;
  forceOutOfStock: boolean;
  availability: "in_stock" | "low_stock" | "out_of_stock";
  showExactStock: boolean;
  images?: string[];
  isPublished: boolean;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}): SerializedItem {
  let serializedCategory: SerializedItem["category"] = null;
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
    stockQuantity: doc.stockQuantity,
    lowStockThreshold: doc.lowStockThreshold,
    forceOutOfStock: doc.forceOutOfStock,
    availability: doc.availability,
    showExactStock: doc.showExactStock,
    images: doc.images ?? [],
    isPublished: doc.isPublished,
    isArchived: doc.isArchived,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export async function getOrCreateSettings(): Promise<SerializedSettings> {
  await connectDB();
  let doc = await Settings.findOne({ singletonKey: "default" }).lean();
  if (!doc) {
    const created = await Settings.create({
      singletonKey: "default",
      ...PLACEHOLDER_SETTINGS,
    });
    doc = created.toObject();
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
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export async function listAdminCategories(): Promise<SerializedCategory[]> {
  await connectDB();

  const [categories, counts] = await Promise.all([
    Category.find().sort({ sortOrder: 1, name: 1 }).lean(),
    Item.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
      { $match: { isArchived: false } },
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
    sortOrder: cat.sortOrder,
    itemCount: countMap.get(String(cat._id)) ?? 0,
    createdAt: cat.createdAt.toISOString(),
    updatedAt: cat.updatedAt.toISOString(),
  }));
}

export async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  await connectDB();

  const [totalActive, published, lowStock, outOfStock, archived, attentionDocs] =
    await Promise.all([
      Item.countDocuments({ isArchived: false }),
      Item.countDocuments({ isArchived: false, isPublished: true }),
      Item.countDocuments({ isArchived: false, availability: "low_stock" }),
      Item.countDocuments({ isArchived: false, availability: "out_of_stock" }),
      Item.countDocuments({ isArchived: true }),
      Item.find({
        isArchived: false,
        availability: { $in: ["low_stock", "out_of_stock"] },
      })
        .sort({ availability: -1, stockQuantity: 1, updatedAt: -1 })
        .limit(10)
        .populate("category", "name slug")
        .lean(),
    ]);

  return {
    totalActive,
    published,
    lowStock,
    outOfStock,
    archived,
    attentionItems: attentionDocs.map((doc) => serializeItem(doc)),
  };
}

export interface AdminItemFilterParams {
  q?: string;
  category?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export async function listAdminItems(params: AdminItemFilterParams) {
  await connectDB();

  const page = Math.max(1, Math.floor(params.page ?? 1));
  const limit = Math.min(50, Math.max(1, Math.floor(params.limit ?? 20)));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {};

  if (params.status === "archived") {
    filter.isArchived = true;
  } else {
    filter.isArchived = false;
    if (params.status === "published") filter.isPublished = true;
    else if (params.status === "draft") filter.isPublished = false;
    else if (params.status === "in_stock") filter.availability = "in_stock";
    else if (params.status === "low_stock") filter.availability = "low_stock";
    else if (params.status === "out_of_stock") filter.availability = "out_of_stock";
  }

  if (params.category && mongoose.isValidObjectId(params.category)) {
    filter.category = new mongoose.Types.ObjectId(params.category);
  }

  const q = params.q?.trim();
  if (q) {
    const safeRegex = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ name: safeRegex }, { brand: safeRegex }, { sku: safeRegex }];
  }

  const [docs, total] = await Promise.all([
    Item.find(filter)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("category", "name slug")
      .lean(),
    Item.countDocuments(filter),
  ]);

  return {
    items: docs.map((doc) => serializeItem(doc)),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getAdminItemById(id: string): Promise<SerializedItem | null> {
  await connectDB();
  if (!mongoose.isValidObjectId(id)) return null;

  const doc = await Item.findById(id).populate("category", "name slug").lean();
  return doc ? serializeItem(doc) : null;
}

export { serializeItem };
