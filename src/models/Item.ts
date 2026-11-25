import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { computeAvailability } from "@/lib/availability";
import {
  AVAILABILITY_STATUSES,
  ITEM_UNITS,
  MAX_ITEM_IMAGES,
} from "@/lib/constants";

const SpecificationSchema = new Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 80 },
    value: { type: String, required: true, trim: true, maxlength: 200 },
  },
  { _id: false }
);

const ItemSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      maxlength: 180,
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    brand: {
      type: String,
      trim: true,
      default: "",
      maxlength: 80,
    },
    sku: {
      type: String,
      trim: true,
      maxlength: 64,
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 3000,
    },
    specifications: {
      type: [SpecificationSchema],
      default: [],
    },
    unit: {
      type: String,
      enum: ITEM_UNITS,
      required: true,
      default: "piece",
    },
    price: {
      type: Number,
      min: 0,
      default: null,
    },
    mrp: {
      type: Number,
      min: 0,
      default: null,
    },
    priceOnRequest: {
      type: Boolean,
      required: true,
      default: false,
    },
    stockQuantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    lowStockThreshold: {
      type: Number,
      required: true,
      min: 0,
      default: 5,
    },
    forceOutOfStock: {
      type: Boolean,
      required: true,
      default: false,
    },
    availability: {
      type: String,
      enum: AVAILABILITY_STATUSES,
      required: true,
      default: "out_of_stock",
      index: true,
    },
    showExactStock: {
      type: Boolean,
      required: true,
      default: false,
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (arr: string[]) => arr.length <= MAX_ITEM_IMAGES,
        message: `Maximum ${MAX_ITEM_IMAGES} images allowed per item.`,
      },
    },
    isPublished: {
      type: Boolean,
      required: true,
      default: false,
      index: true,
    },
    isArchived: {
      type: Boolean,
      required: true,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

ItemSchema.pre("save", function () {
  if (typeof this.sku === "string") {
    const trimmed = this.sku.trim();
    this.sku = trimmed.length > 0 ? trimmed : undefined;
  }

  this.availability = computeAvailability({
    stockQuantity: this.stockQuantity,
    lowStockThreshold: this.lowStockThreshold,
    forceOutOfStock: this.forceOutOfStock,
  });
});

ItemSchema.index({ name: "text", brand: "text", description: "text" });
ItemSchema.index({ isPublished: 1, isArchived: 1, category: 1, availability: 1 });
ItemSchema.index(
  { sku: 1 },
  {
    unique: true,
    partialFilterExpression: { sku: { $type: "string" } },
  }
);

export type ItemDoc = InferSchemaType<typeof ItemSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Item: Model<ItemDoc> =
  (mongoose.models.Item as Model<ItemDoc>) ||
  mongoose.model<ItemDoc>("Item", ItemSchema);
