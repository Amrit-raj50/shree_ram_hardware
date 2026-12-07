import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { PLACEHOLDER_SETTINGS } from "../lib/constants";
import { slugify } from "../lib/slug";
import { Category } from "../models/Category";
import { Item } from "../models/Item";
import { Settings } from "../models/Settings";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function seed() {
  loadEnvLocal();

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error(
      "MONGODB_URI is missing. Copy .env.example to .env.local and set MONGODB_URI."
    );
    process.exit(1);
  }

  await mongoose.connect(uri, { bufferCommands: false });
  console.log("Connected to MongoDB.");

  // 1. Settings (upsert only if missing so real edits are preserved)
  await Settings.updateOne(
    { singletonKey: "default" },
    {
      $setOnInsert: {
        singletonKey: "default",
        ...PLACEHOLDER_SETTINGS,
      },
    },
    { upsert: true }
  );
  console.log("Verified Settings document (Shree Ram Hardware + placeholders).");

  // 2. Clearly labeled SAMPLE categories
  const sampleCategories = [
    { name: "SAMPLE - Fasteners & Screws", sortOrder: 1 },
    { name: "SAMPLE - Hand Tools", sortOrder: 2 },
    { name: "SAMPLE - Plumbing & Pipes", sortOrder: 3 },
    { name: "SAMPLE - Electricals", sortOrder: 4 },
  ];

  const categoryMap = new Map<string, mongoose.Types.ObjectId>();
  for (const cat of sampleCategories) {
    const slug = slugify(cat.name);
    const doc = await Category.findOneAndUpdate(
      { slug },
      {
        $setOnInsert: {
          name: cat.name,
          slug,
          sortOrder: cat.sortOrder,
        },
      },
      { new: true, upsert: true }
    );
    categoryMap.set(cat.name, doc._id);
  }
  console.log(`Ensured ${sampleCategories.length} SAMPLE categories.`);

  // 3. Clearly labeled SAMPLE items (all prices/stock are sample placeholders)
  const sampleItems = [
    {
      name: "SAMPLE ITEM - Steel Wood Screw 2 Inch (Box)",
      categoryName: "SAMPLE - Fasteners & Screws",
      brand: "SAMPLE BRAND",
      sku: "SAMPLE-SKU-001",
      description:
        "Placeholder sample item for testing catalog and admin editing. Replace or delete before going live.",
      specifications: [
        { label: "Size", value: "2 inch (sample)" },
        { label: "Material", value: "Mild Steel (sample)" },
      ],
      unit: "box" as const,
      price: 120,
      mrp: 150,
      priceOnRequest: false,
      stockQuantity: 25,
      lowStockThreshold: 5,
      forceOutOfStock: false,
      showExactStock: false,
      isPublished: true,
      isArchived: false,
    },
    {
      name: "SAMPLE ITEM - Adjustable Wrench 10 Inch",
      categoryName: "SAMPLE - Hand Tools",
      brand: "SAMPLE BRAND",
      sku: "SAMPLE-SKU-002",
      description:
        "Placeholder sample hand tool. Update with real product photo and pricing.",
      specifications: [{ label: "Length", value: "10 inch (sample)" }],
      unit: "piece" as const,
      price: 350,
      mrp: 420,
      priceOnRequest: false,
      stockQuantity: 3,
      lowStockThreshold: 5,
      forceOutOfStock: false,
      showExactStock: false,
      isPublished: true,
      isArchived: false,
    },
    {
      name: "SAMPLE ITEM - UPVC Pipe 1 Inch (10 ft)",
      categoryName: "SAMPLE - Plumbing & Pipes",
      brand: "SAMPLE BRAND",
      sku: "SAMPLE-SKU-003",
      description:
        "Placeholder sample plumbing item with price-on-request enabled.",
      specifications: [
        { label: "Diameter", value: "1 inch (sample)" },
        { label: "Length", value: "10 feet (sample)" },
      ],
      unit: "piece" as const,
      price: null,
      mrp: null,
      priceOnRequest: true,
      stockQuantity: 15,
      lowStockThreshold: 5,
      forceOutOfStock: false,
      showExactStock: false,
      isPublished: true,
      isArchived: false,
    },
    {
      name: "SAMPLE ITEM - PVC Insulation Tape Roll",
      categoryName: "SAMPLE - Electricals",
      brand: "SAMPLE BRAND",
      sku: "SAMPLE-SKU-004",
      description: "Placeholder sample item currently out of stock.",
      specifications: [{ label: "Width", value: "18 mm (sample)" }],
      unit: "roll" as const,
      price: 25,
      mrp: 30,
      priceOnRequest: false,
      stockQuantity: 0,
      lowStockThreshold: 10,
      forceOutOfStock: false,
      showExactStock: false,
      isPublished: true,
      isArchived: false,
    },
    {
      name: "SAMPLE ITEM - Unpublished Draft Brass Padlock",
      categoryName: "SAMPLE - Hand Tools",
      brand: "SAMPLE BRAND",
      sku: "SAMPLE-SKU-005",
      description:
        "Placeholder draft item (unpublished). Should stay hidden from customers.",
      specifications: [{ label: "Size", value: "50 mm (sample)" }],
      unit: "piece" as const,
      price: 280,
      mrp: null,
      priceOnRequest: false,
      stockQuantity: 8,
      lowStockThreshold: 3,
      forceOutOfStock: false,
      showExactStock: false,
      isPublished: false,
      isArchived: false,
    },
    {
      name: "SAMPLE ITEM - Archived Legacy Item",
      categoryName: "SAMPLE - Fasteners & Screws",
      brand: "SAMPLE BRAND",
      sku: "SAMPLE-SKU-006",
      description: "Placeholder archived item for testing restore/delete.",
      specifications: [],
      unit: "packet" as const,
      price: 60,
      mrp: null,
      priceOnRequest: false,
      stockQuantity: 0,
      lowStockThreshold: 5,
      forceOutOfStock: false,
      showExactStock: false,
      isPublished: false,
      isArchived: true,
    },
  ];

  let insertedCount = 0;
  for (const sample of sampleItems) {
    const slug = slugify(sample.name);
    const exists = await Item.exists({ slug });
    if (exists) continue;

    const categoryId = categoryMap.get(sample.categoryName);
    if (!categoryId) continue;

    await Item.create({
      name: sample.name,
      slug,
      category: categoryId,
      brand: sample.brand,
      sku: sample.sku,
      description: sample.description,
      specifications: sample.specifications,
      unit: sample.unit,
      price: sample.price,
      mrp: sample.mrp,
      priceOnRequest: sample.priceOnRequest,
      stockQuantity: sample.stockQuantity,
      lowStockThreshold: sample.lowStockThreshold,
      forceOutOfStock: sample.forceOutOfStock,
      showExactStock: sample.showExactStock,
      images: [],
      isPublished: sample.isPublished,
      isArchived: sample.isArchived,
    });
    insertedCount += 1;
  }

  console.log(`Inserted ${insertedCount} new SAMPLE item(s).`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
