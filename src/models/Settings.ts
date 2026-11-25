import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { PLACEHOLDER_SETTINGS } from "@/lib/constants";

const SettingsSchema = new Schema(
  {
    singletonKey: {
      type: String,
      required: true,
      unique: true,
      default: "default",
    },
    shopName: {
      type: String,
      required: true,
      trim: true,
      default: PLACEHOLDER_SETTINGS.shopName,
      maxlength: 100,
    },
    shopNameHindi: {
      type: String,
      trim: true,
      default: PLACEHOLDER_SETTINGS.shopNameHindi,
      maxlength: 120,
    },
    tagline: {
      type: String,
      trim: true,
      default: PLACEHOLDER_SETTINGS.tagline,
      maxlength: 200,
    },
    address: {
      type: String,
      trim: true,
      default: PLACEHOLDER_SETTINGS.address,
      maxlength: 400,
    },
    phone: {
      type: String,
      trim: true,
      default: PLACEHOLDER_SETTINGS.phone,
      maxlength: 60,
    },
    whatsappNumber: {
      type: String,
      trim: true,
      default: PLACEHOLDER_SETTINGS.whatsappNumber,
      maxlength: 60,
    },
    openingHours: {
      type: String,
      trim: true,
      default: PLACEHOLDER_SETTINGS.openingHours,
      maxlength: 200,
    },
    mapLink: {
      type: String,
      trim: true,
      default: PLACEHOLDER_SETTINGS.mapLink,
      maxlength: 500,
    },
    logoUrl: {
      type: String,
      trim: true,
      default: PLACEHOLDER_SETTINGS.logoUrl,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
  }
);

export type SettingsDoc = InferSchemaType<typeof SettingsSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Settings: Model<SettingsDoc> =
  (mongoose.models.Settings as Model<SettingsDoc>) ||
  mongoose.model<SettingsDoc>("Settings", SettingsSchema);
