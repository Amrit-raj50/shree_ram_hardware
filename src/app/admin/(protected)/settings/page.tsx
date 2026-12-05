import { Suspense } from "react";
import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { getOrCreateSettings } from "@/lib/admin-data";
import { requireAdminPage } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Shop Settings",
};

async function SettingsContent() {
  await requireAdminPage();
  const settings = await getOrCreateSettings();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Shop Settings</h1>
        <p className="text-sm text-slate-600">
          Update the details displayed to customers across the website. Replace
          any placeholder text with your real shop details.
        </p>
      </div>
      <SettingsForm initialSettings={settings} />
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          Loading settings...
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
