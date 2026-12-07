import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { PLACEHOLDER_SETTINGS, type ItemUnit } from "../lib/constants";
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

interface ProductSeed {
  name: string;
  categoryName: string;
  brand: string;
  sku: string;
  description: string;
  specifications: { label: string; value: string }[];
  unit: ItemUnit;
  price: number | null;
  mrp: number | null;
  priceOnRequest?: boolean;
  stockQuantity: number;
  lowStockThreshold: number;
  image: string;
}

const CATEGORIES = [
  { name: "Hand Tools", sortOrder: 1 },
  { name: "Power Tools & Accessories", sortOrder: 2 },
  { name: "Fasteners & Screws", sortOrder: 3 },
  { name: "Plumbing & Pipes", sortOrder: 4 },
  { name: "Electricals", sortOrder: 5 },
  { name: "Locks, Paints & Safety", sortOrder: 6 },
];

const PRODUCTS: ProductSeed[] = [
  {
    name: "Forged Steel Claw Hammer (16 oz)",
    categoryName: "Hand Tools",
    brand: "Stanley",
    sku: "SRH-HT-001",
    description:
      "Drop-forged high-carbon steel claw hammer with anti-slip fiberglass grip for carpentry, framing, and general nail pulling.",
    specifications: [
      { label: "Head Weight", value: "16 oz (450 g)" },
      { label: "Handle", value: "Shock-absorbing fiberglass" },
    ],
    unit: "piece",
    price: 385,
    mrp: 450,
    stockQuantity: 24,
    lowStockThreshold: 5,
    image: "/products/claw-hammer.jpg",
  },
  {
    name: "Chrome Vanadium Adjustable Wrench (10 Inch)",
    categoryName: "Hand Tools",
    brand: "Taparia",
    sku: "SRH-HT-002",
    description:
      "Precision-machined 10-inch adjustable spanner with laser-etched metric scale and corrosion-resistant satin chrome finish.",
    specifications: [
      { label: "Length", value: "250 mm (10 inch)" },
      { label: "Jaw Capacity", value: "Up to 30 mm" },
    ],
    unit: "piece",
    price: 340,
    mrp: 410,
    stockQuantity: 18,
    lowStockThreshold: 5,
    image: "/products/adjustable-wrench.jpg",
  },
  {
    name: "Insulated Combination Pliers (8 Inch)",
    categoryName: "Hand Tools",
    brand: "Taparia",
    sku: "SRH-HT-003",
    description:
      "Heavy-duty combination cutting and gripping pliers with induction-hardened cutting edges and dual-color insulated sleeves.",
    specifications: [
      { label: "Length", value: "200 mm (8 inch)" },
      { label: "Material", value: "Chrome Vanadium Steel" },
    ],
    unit: "piece",
    price: 265,
    mrp: 315,
    stockQuantity: 30,
    lowStockThreshold: 6,
    image: "/products/combination-pliers.jpg",
  },
  {
    name: "6-Piece Precision Screwdriver Set",
    categoryName: "Hand Tools",
    brand: "Stanley",
    sku: "SRH-HT-004",
    description:
      "Magnetic-tip slotted and Phillips screwdriver set with ergonomic bi-material handles for electrical and household repairs.",
    specifications: [
      { label: "Pieces", value: "6 (3 Slotted, 3 Phillips)" },
      { label: "Tip Type", value: "Magnetized Chrome Vanadium" },
    ],
    unit: "set",
    price: 490,
    mrp: 580,
    stockQuantity: 15,
    lowStockThreshold: 4,
    image: "/products/screwdriver-set.jpg",
  },
  {
    name: "Tubular Frame Hacksaw with 12 Inch Blade",
    categoryName: "Hand Tools",
    brand: "Taparia",
    sku: "SRH-HT-005",
    description:
      "Rigid tubular steel hacksaw frame with high-tension blade adjustment for cutting metal pipes, rods, and PVC.",
    specifications: [
      { label: "Blade Size", value: "300 mm (12 inch)" },
      { label: "Frame", value: "Powder-coated tubular steel" },
    ],
    unit: "piece",
    price: 295,
    mrp: 350,
    stockQuantity: 14,
    lowStockThreshold: 4,
    image: "/products/hacksaw.jpg",
  },
  {
    name: "Steel Measuring Tape (5 Metre / 16 ft)",
    categoryName: "Hand Tools",
    brand: "Freemans",
    sku: "SRH-HT-006",
    description:
      "Compact ABS-cased measuring tape with smooth thumb lock, belt clip, and dual metric/imperial markings.",
    specifications: [
      { label: "Length", value: "5 m / 16 ft" },
      { label: "Blade Width", value: "19 mm" },
    ],
    unit: "piece",
    price: 165,
    mrp: 200,
    stockQuantity: 40,
    lowStockThreshold: 8,
    image: "/products/measuring-tape.jpg",
  },
  {
    name: "Magnetic Box Spirit Level (18 Inch)",
    categoryName: "Hand Tools",
    brand: "Freemans",
    sku: "SRH-HT-007",
    description:
      "Heavy-duty aluminum box-section spirit level with 3 shockproof acrylic vials (horizontal, vertical, 45-degree).",
    specifications: [
      { label: "Length", value: "450 mm (18 inch)" },
      { label: "Accuracy", value: "0.5 mm/m" },
    ],
    unit: "piece",
    price: 420,
    mrp: 495,
    stockQuantity: 12,
    lowStockThreshold: 3,
    image: "/products/spirit-level.jpg",
  },
  {
    name: "12V Cordless Drill Driver Kit",
    categoryName: "Power Tools & Accessories",
    brand: "Bosch",
    sku: "SRH-PT-001",
    description:
      "Compact 2-speed cordless drill driver with 10mm keyless chuck, LED work light, and lithium-ion battery pack.",
    specifications: [
      { label: "Battery", value: "12V Li-Ion" },
      { label: "Chuck Size", value: "10 mm Keyless" },
    ],
    unit: "set",
    price: 4650,
    mrp: 5400,
    stockQuantity: 6,
    lowStockThreshold: 2,
    image: "/products/cordless-drill.jpg",
  },
  {
    name: "4-Inch Heavy Duty Angle Grinder (850W)",
    categoryName: "Power Tools & Accessories",
    brand: "Bosch",
    sku: "SRH-PT-002",
    description:
      "High-torque 850W angle grinder for metal cutting, weld grinding, and stone polishing with burst-proof wheel guard.",
    specifications: [
      { label: "Power", value: "850 W" },
      { label: "Disc Diameter", value: "100 mm (4 inch)" },
    ],
    unit: "piece",
    price: 2890,
    mrp: 3350,
    stockQuantity: 8,
    lowStockThreshold: 2,
    image: "/products/angle-grinder.jpg",
  },
  {
    name: "HSS Twist Drill Bit Set (13 Pieces, 1.5–6.5mm)",
    categoryName: "Power Tools & Accessories",
    brand: "Bosch",
    sku: "SRH-PT-003",
    description:
      "High-speed steel drill bit assortment in metal index case for drilling steel, aluminum, wood, and plastic.",
    specifications: [
      { label: "Sizes", value: "1.5 mm to 6.5 mm (13 pcs)" },
      { label: "Material", value: "HSS-G" },
    ],
    unit: "set",
    price: 540,
    mrp: 650,
    stockQuantity: 20,
    lowStockThreshold: 5,
    image: "/products/drill-bit-set.png",
  },
  {
    name: "Countersunk Wood Screws 2 Inch (Box of 200)",
    categoryName: "Fasteners & Screws",
    brand: "Nettlefolds",
    sku: "SRH-FS-001",
    description:
      "Zinc-plated mild steel countersunk wood screws with sharp deep threads for furniture, plywood, and timber joinery.",
    specifications: [
      { label: "Size", value: "No. 8 x 2 inch (50 mm)" },
      { label: "Pack Quantity", value: "200 pieces" },
    ],
    unit: "box",
    price: 185,
    mrp: 220,
    stockQuantity: 35,
    lowStockThreshold: 8,
    image: "/products/wood-screws.jpg",
  },
  {
    name: "Galvanized Hex Bolts & Nuts M10 x 50mm (Pack of 25)",
    categoryName: "Fasteners & Screws",
    brand: "Unbrako",
    sku: "SRH-FS-002",
    description:
      "High-tensile galvanized hexagonal bolts with matching nuts for structural framing, gates, and machinery.",
    specifications: [
      { label: "Thread Size", value: "M10 x 50 mm" },
      { label: "Finish", value: "Hot-dip Galvanized" },
    ],
    unit: "packet",
    price: 260,
    mrp: 310,
    stockQuantity: 28,
    lowStockThreshold: 6,
    image: "/products/hex-bolts-nuts.jpg",
  },
  {
    name: "Nylon Wall Plugs / Rawl Anchors 8mm (Box of 100)",
    categoryName: "Fasteners & Screws",
    brand: "Fischer",
    sku: "SRH-FS-003",
    description:
      "Heavy-grip expansion nylon wall plugs for secure mounting of shelves, brackets, and curtain rods in brick and concrete.",
    specifications: [
      { label: "Drill Size", value: "8 mm" },
      { label: "Quantity", value: "100 plugs" },
    ],
    unit: "box",
    price: 140,
    mrp: 175,
    stockQuantity: 45,
    lowStockThreshold: 10,
    image: "/products/wall-plugs-anchors.jpg",
  },
  {
    name: "UPVC 90-Degree Elbow Fitting (1 Inch)",
    categoryName: "Plumbing & Pipes",
    brand: "Astral",
    sku: "SRH-PL-001",
    description:
      "Schedule 40 lead-free UPVC 90-degree elbow fitting for cold water plumbing lines with leak-proof solvent weld joints.",
    specifications: [
      { label: "Diameter", value: "1 inch (25 mm)" },
      { label: "Pressure Rating", value: "Schedule 40" },
    ],
    unit: "piece",
    price: 28,
    mrp: 35,
    stockQuantity: 120,
    lowStockThreshold: 25,
    image: "/products/pvc-pipe-fittings.jpg",
  },
  {
    name: "Forged Brass Ball Valve (1/2 Inch BSP)",
    categoryName: "Plumbing & Pipes",
    brand: "Zoloto",
    sku: "SRH-PL-002",
    description:
      "Full-bore forged brass quarter-turn ball valve with PVC-sleeved lever handle for domestic water lines.",
    specifications: [
      { label: "Size", value: "1/2 inch (15 mm) BSP" },
      { label: "Body", value: "Forged Brass" },
    ],
    unit: "piece",
    price: 245,
    mrp: 290,
    stockQuantity: 22,
    lowStockThreshold: 5,
    image: "/products/ball-valve.jpg",
  },
  {
    name: "Chrome Plated Brass Bib Cock / Water Tap",
    categoryName: "Plumbing & Pipes",
    brand: "Jaquar",
    sku: "SRH-PL-003",
    description:
      "Quarter-turn wall-mounted brass bib cock with mirror chrome finish and built-in foam flow aerator.",
    specifications: [
      { label: "Thread", value: "1/2 inch BSP" },
      { label: "Finish", value: "Mirror Chrome" },
    ],
    unit: "piece",
    price: 680,
    mrp: 790,
    stockQuantity: 16,
    lowStockThreshold: 4,
    image: "/products/water-tap-faucet.jpg",
  },
  {
    name: "PTFE Teflon Thread Seal Tape (12mm x 10m)",
    categoryName: "Plumbing & Pipes",
    brand: "Pidilite",
    sku: "SRH-PL-004",
    description:
      "High-density PTFE plumber's thread seal tape for watertight sealing of threaded metal and PVC pipe joints.",
    specifications: [
      { label: "Dimensions", value: "12 mm x 10 m" },
      { label: "Pack", value: "Single Roll" },
    ],
    unit: "roll",
    price: 25,
    mrp: 30,
    stockQuantity: 90,
    lowStockThreshold: 20,
    image: "/products/teflon-tape.jpg",
  },
  {
    name: "FR PVC Copper Electrical Wire 1.5 sq.mm (90m Coil)",
    categoryName: "Electricals",
    brand: "Finolex",
    sku: "SRH-EL-001",
    description:
      "Flame-retardant multi-strand electrolytic copper house wiring cable suitable for lighting and 6A socket circuits.",
    specifications: [
      { label: "Cross Section", value: "1.5 sq. mm" },
      { label: "Coil Length", value: "90 metres" },
    ],
    unit: "roll",
    price: 1680,
    mrp: 1950,
    stockQuantity: 14,
    lowStockThreshold: 3,
    image: "/products/electrical-wire-coil.jpg",
  },
  {
    name: "Single Pole MCB Circuit Breaker (16A C-Curve)",
    categoryName: "Electricals",
    brand: "Havells",
    sku: "SRH-EL-002",
    description:
      "10kA breaking capacity single-pole miniature circuit breaker for overload and short-circuit protection in distribution boards.",
    specifications: [
      { label: "Current Rating", value: "16 A (C-Curve)" },
      { label: "Breaking Capacity", value: "10 kA" },
    ],
    unit: "piece",
    price: 215,
    mrp: 260,
    stockQuantity: 32,
    lowStockThreshold: 8,
    image: "/products/mcb-circuit-breaker.jpg",
  },
  {
    name: "4-Socket Surge Protected Extension Board (2m Cable)",
    categoryName: "Electricals",
    brand: "Anchor",
    sku: "SRH-EL-003",
    description:
      "Heavy-duty 4-way universal extension strip with master switch, LED indicator, and 2-metre 3-core copper cord.",
    specifications: [
      { label: "Sockets", value: "4 Universal 6A" },
      { label: "Cord Length", value: "2 metres" },
    ],
    unit: "piece",
    price: 440,
    mrp: 525,
    stockQuantity: 19,
    lowStockThreshold: 5,
    image: "/products/extension-cord.jpg",
  },
  {
    name: "Double-Locking Brass Padlock (50mm, 3 Keys)",
    categoryName: "Locks, Paints & Safety",
    brand: "Godrej",
    sku: "SRH-LP-001",
    description:
      "Solid brass body padlock with hardened steel shackle and 7-lever rust-resistant mechanism for shutters, gates, and doors.",
    specifications: [
      { label: "Body Width", value: "50 mm" },
      { label: "Keys Included", value: "3 Brass Keys" },
    ],
    unit: "piece",
    price: 460,
    mrp: 540,
    stockQuantity: 20,
    lowStockThreshold: 5,
    image: "/products/brass-padlock.jpg",
  },
  {
    name: "Stainless Steel Ball-Bearing Door Hinge (4 Inch, Pair)",
    categoryName: "Locks, Paints & Safety",
    brand: "Dorma",
    sku: "SRH-LP-002",
    description:
      "304-grade stainless steel heavy-duty butt hinges with smooth ball bearings and matching SS mounting screws.",
    specifications: [
      { label: "Size", value: "4 x 3 x 2.5 mm" },
      { label: "Material", value: "SS 304 Matte" },
    ],
    unit: "pair",
    price: 290,
    mrp: 350,
    stockQuantity: 26,
    lowStockThreshold: 6,
    image: "/products/door-hinge.jpg",
  },
  {
    name: "9-Inch Microfiber Paint Roller with Handle",
    categoryName: "Locks, Paints & Safety",
    brand: "Asian Paints",
    sku: "SRH-LP-003",
    description:
      "Lint-free 9-inch microfiber paint roller sleeve with sturdy galvanized frame for smooth interior and exterior emulsion coats.",
    specifications: [
      { label: "Width", value: "225 mm (9 inch)" },
      { label: "Pile", value: "12 mm Microfiber" },
    ],
    unit: "piece",
    price: 210,
    mrp: 250,
    stockQuantity: 25,
    lowStockThreshold: 5,
    image: "/products/paint-roller-brush.jpg",
  },
  {
    name: "Nitrile-Coated Heavy Duty Work Safety Gloves",
    categoryName: "Locks, Paints & Safety",
    brand: "3M",
    sku: "SRH-LP-004",
    description:
      "Cut-resistant breathable knit gloves with textured nitrile palm coating for superior grip on oily or rough hardware.",
    specifications: [
      { label: "Size", value: "Large (Universal Fit)" },
      { label: "Coating", value: "Sandy Nitrile Palm" },
    ],
    unit: "pair",
    price: 135,
    mrp: 165,
    stockQuantity: 4,
    lowStockThreshold: 6,
    image: "/products/safety-gloves.jpg",
  },
];

async function seedProducts() {
  loadEnvLocal();

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI is missing in .env.local");
    process.exit(1);
  }

  await mongoose.connect(uri, { bufferCommands: false });
  console.log("Connected to MongoDB.");

  await Settings.updateOne(
    { singletonKey: "default" },
    { $setOnInsert: { singletonKey: "default", ...PLACEHOLDER_SETTINGS } },
    { upsert: true }
  );

  const categoryMap = new Map<string, mongoose.Types.ObjectId>();
  for (const cat of CATEGORIES) {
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
  console.log(`Ensured ${CATEGORIES.length} categories.`);

  let created = 0;
  let updated = 0;
  for (const p of PRODUCTS) {
    const slug = slugify(p.name);
    const categoryId = categoryMap.get(p.categoryName);
    if (!categoryId) continue;

    const existing = await Item.findOne({ slug });
    if (existing) {
      if (existing.images.length === 0) {
        existing.images = [p.image];
        await existing.save();
        updated += 1;
      }
      continue;
    }

    await Item.create({
      name: p.name,
      slug,
      category: categoryId,
      brand: p.brand,
      sku: p.sku,
      description: p.description,
      specifications: p.specifications,
      unit: p.unit,
      price: p.price,
      mrp: p.mrp,
      priceOnRequest: Boolean(p.priceOnRequest),
      stockQuantity: p.stockQuantity,
      lowStockThreshold: p.lowStockThreshold,
      forceOutOfStock: false,
      showExactStock: false,
      images: [p.image],
      isPublished: true,
      isArchived: false,
    });
    created += 1;
  }

  const totalItems = await Item.countDocuments({ isArchived: false });
  const totalPublished = await Item.countDocuments({
    isPublished: true,
    isArchived: false,
  });

  console.log(
    `Done! Created ${created} new products, updated ${updated}. Total active items in DB: ${totalItems} (${totalPublished} published).`
  );
  await mongoose.disconnect();
}

seedProducts().catch((err) => {
  console.error("Seed products failed:", err);
  process.exit(1);
});
