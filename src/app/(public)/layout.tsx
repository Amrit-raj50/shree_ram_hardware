import { Suspense, type ReactNode } from "react";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StoreHeader } from "@/components/store/StoreHeader";
import { PLACEHOLDER_SETTINGS } from "@/lib/constants";
import { getPublicSettings } from "@/lib/public-data";
import { buildLocalBusinessJsonLd, serializeJsonLd } from "@/lib/seo";

async function PublicShell({ children }: { children: ReactNode }) {
  const settings = await getPublicSettings();
  const localBusinessJsonLd = serializeJsonLd(
    buildLocalBusinessJsonLd(settings)
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: localBusinessJsonLd }}
      />
      <StoreHeader settings={settings} />
      <main className="flex-1">{children}</main>
      <StoreFooter settings={settings} />
    </div>
  );
}

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
          <StoreHeader settings={{ ...PLACEHOLDER_SETTINGS }} />
          <main className="flex-1">{children}</main>
          <StoreFooter settings={{ ...PLACEHOLDER_SETTINGS }} />
        </div>
      }
    >
      <PublicShell>{children}</PublicShell>
    </Suspense>
  );
}
