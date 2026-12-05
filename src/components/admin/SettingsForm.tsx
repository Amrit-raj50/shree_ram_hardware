"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import type { SerializedSettings } from "@/lib/admin-data";
import { settingsSchema } from "@/lib/validators/settings";
import { ImageUploader } from "./ImageUploader";
import { useToast } from "./ToastProvider";

export function SettingsForm({
  initialSettings,
}: {
  initialSettings: SerializedSettings;
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [shopName, setShopName] = useState(initialSettings.shopName);
  const [shopNameHindi, setShopNameHindi] = useState(
    initialSettings.shopNameHindi
  );
  const [tagline, setTagline] = useState(initialSettings.tagline);
  const [address, setAddress] = useState(initialSettings.address);
  const [phone, setPhone] = useState(initialSettings.phone);
  const [whatsappNumber, setWhatsappNumber] = useState(
    initialSettings.whatsappNumber
  );
  const [openingHours, setOpeningHours] = useState(
    initialSettings.openingHours
  );
  const [mapLink, setMapLink] = useState(initialSettings.mapLink);
  const [logoUrl, setLogoUrl] = useState(initialSettings.logoUrl);

  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFieldErrors({});

    const parsed = settingsSchema.safeParse({
      shopName,
      shopNameHindi,
      tagline,
      address,
      phone,
      whatsappNumber,
      openingHours,
      mapLink,
      logoUrl,
    });

    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      showToast("Please check the highlighted settings fields.", "error");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        if (payload.fieldErrors) setFieldErrors(payload.fieldErrors);
        showToast(payload.error ?? "Failed to save settings.", "error");
        return;
      }

      showToast("Shop settings saved.");
      router.refresh();
    } catch {
      showToast("Network error while saving settings.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Shop Identity</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-800">
              Shop Name *
            </label>
            <input
              type="text"
              required
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="w-full min-h-12 rounded-xl border border-slate-300 px-4 text-base text-slate-900"
            />
            {fieldErrors.shopName?.[0] && (
              <p className="text-xs font-medium text-red-600">
                {fieldErrors.shopName[0]}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-800">
              Shop Name in Hindi (optional)
            </label>
            <input
              type="text"
              value={shopNameHindi}
              onChange={(e) => setShopNameHindi(e.target.value)}
              placeholder="e.g. श्री राम हार्डवेयर"
              className="w-full min-h-12 rounded-xl border border-slate-300 px-4 text-base text-slate-900"
            />
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label className="block text-sm font-semibold text-slate-800">
              Tagline
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full min-h-12 rounded-xl border border-slate-300 px-4 text-base text-slate-900"
            />
          </div>
        </div>

        <ImageUploader
          images={logoUrl ? [logoUrl] : []}
          onChange={(imgs) => setLogoUrl(imgs[0] ?? "")}
          maxImages={1}
          kind="logo"
          label="Shop Logo (optional)"
          hint="If uploaded, this logo replaces the text wordmark in the website header."
        />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          Contact &amp; Location
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-800">
              Phone Number
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-12 rounded-xl border border-slate-300 px-4 text-base text-slate-900"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-800">
              WhatsApp Number
            </label>
            <input
              type="text"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="e.g. +9198XXXXXXXX"
              className="w-full min-h-12 rounded-xl border border-slate-300 px-4 text-base text-slate-900"
            />
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label className="block text-sm font-semibold text-slate-800">
              Shop Address
            </label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base text-slate-900"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-800">
              Opening Hours
            </label>
            <input
              type="text"
              value={openingHours}
              onChange={(e) => setOpeningHours(e.target.value)}
              className="w-full min-h-12 rounded-xl border border-slate-300 px-4 text-base text-slate-900"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-800">
              Google Maps Link (optional)
            </label>
            <input
              type="url"
              value={mapLink}
              onChange={(e) => setMapLink(e.target.value)}
              placeholder="https://maps.google.com/..."
              className="w-full min-h-12 rounded-xl border border-slate-300 px-4 text-base text-slate-900"
            />
            {fieldErrors.mapLink?.[0] && (
              <p className="text-xs font-medium text-red-600">
                {fieldErrors.mapLink[0]}
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="min-h-12 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-base font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          <Save className="h-5 w-5" />
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </div>
    </form>
  );
}
