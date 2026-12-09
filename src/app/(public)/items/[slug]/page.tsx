import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle, Phone } from "lucide-react";
import { AvailabilityBadge } from "@/components/store/AvailabilityBadge";
import { ItemImageGallery } from "@/components/store/ItemImageGallery";
import { SHOP_NAME } from "@/lib/constants";
import { formatTelHref, formatWhatsAppHref } from "@/lib/contact";
import { getPublicItemBySlug, getPublicSettings } from "@/lib/public-data";
import { buildProductJsonLd, serializeJsonLd } from "@/lib/seo";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const item = await getPublicItemBySlug(slug);

  if (!item) {
    return {
      title: "Item Not Found",
    };
  }

  const priceText =
    !item.priceOnRequest && item.price !== null
      ? `₹${item.price.toLocaleString("en-IN")} per ${item.unit}`
      : "Ask in shop for price";

  const description = item.description
    ? item.description.slice(0, 160)
    : `${item.name}${item.brand ? ` (${item.brand})` : ""} - ${priceText} at ${SHOP_NAME}.`;

  return {
    title: item.name,
    description,
    alternates: {
      canonical: `/items/${slug}`,
    },
    openGraph: {
      title: `${item.name} | ${SHOP_NAME}`,
      description,
      siteName: SHOP_NAME,
      type: "website",
      images: item.images[0] ? [{ url: item.images[0], alt: item.name }] : [],
    },
  };
}

async function ItemDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [item, settings] = await Promise.all([
    getPublicItemBySlug(slug),
    getPublicSettings(),
  ]);

  if (!item) {
    notFound();
  }

  const telHref = formatTelHref(settings.phone);
  const waHref = formatWhatsAppHref(settings.whatsappNumber, item.name);

  const hasNumericPrice = !item.priceOnRequest && item.price !== null;
  const showMrp =
    hasNumericPrice &&
    item.mrp !== null &&
    item.price !== null &&
    item.mrp > item.price;

  const productJsonLd = serializeJsonLd(buildProductJsonLd(item, settings));

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10 space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: productJsonLd }}
      />
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-600"
      >
        <Link href="/" className="hover:text-slate-900">
          Home
        </Link>
        <span>/</span>
        <Link href="/items" className="hover:text-slate-900">
          Catalog
        </Link>
        {item.category ? (
          <>
            <span>/</span>
            <Link
              href={`/items?category=${encodeURIComponent(item.category.slug)}`}
              className="hover:text-slate-900"
            >
              {item.category.name}
            </Link>
          </>
        ) : null}
      </nav>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        <ItemImageGallery images={item.images} itemName={item.name} />

        <div className="space-y-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-700">
              {item.category ? <span>{item.category.name}</span> : null}
              {item.brand ? (
                <>
                  <span>·</span>
                  <span className="text-slate-600">{item.brand}</span>
                </>
              ) : null}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">
              {item.name}
            </h1>

            {item.sku ? (
              <p className="text-xs font-mono text-slate-500">
                Item Code: {item.sku}
              </p>
            ) : null}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                {hasNumericPrice && item.price !== null ? (
                  <div className="flex items-baseline flex-wrap gap-2">
                    <span className="text-3xl font-bold text-slate-900">
                      ₹{item.price.toLocaleString("en-IN")}
                    </span>
                    {showMrp && item.mrp !== null ? (
                      <span className="text-base text-slate-400 line-through">
                        ₹{item.mrp.toLocaleString("en-IN")}
                      </span>
                    ) : null}
                    <span className="text-sm text-slate-600">
                      per {item.unit}
                    </span>
                  </div>
                ) : (
                  <div>
                    <span className="text-2xl font-bold text-amber-800">
                      Ask in shop
                    </span>
                    <span className="ml-2 text-sm text-slate-600">
                      (sold per {item.unit})
                    </span>
                  </div>
                )}
              </div>

              <AvailabilityBadge
                availability={item.availability}
                exactStock={item.exactStock}
                unit={item.unit}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {telHref ? (
                <a
                  href={telHref}
                  className="min-h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
                >
                  <Phone className="h-4 w-4" />
                  Call shop
                </a>
              ) : (
                <Link
                  href="/contact"
                  className="min-h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
                >
                  <Phone className="h-4 w-4" />
                  Call shop
                </Link>
              )}

              {waHref ? (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp about this item
                </a>
              ) : (
                <Link
                  href="/contact"
                  className="min-h-12 inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp / Contact
                </Link>
              )}
            </div>
          </div>

          {item.description ? (
            <div className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">Description</h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {item.description}
              </p>
            </div>
          ) : null}

          {item.specifications.length > 0 ? (
            <div className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">
                Specifications
              </h2>
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <dl className="divide-y divide-slate-100 text-sm">
                  {item.specifications.map((spec, idx) => (
                    <div
                      key={`${spec.label}-${idx}`}
                      className="grid grid-cols-2 gap-4 px-4 py-3"
                    >
                      <dt className="font-medium text-slate-600">
                        {spec.label}
                      </dt>
                      <dd className="font-semibold text-slate-900">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          ) : null}

          <div className="pt-2">
            <Link
              href="/items"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to catalog
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ItemDetailPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-slate-500">
          Loading item details...
        </div>
      }
    >
      <ItemDetailContent params={params} />
    </Suspense>
  );
}
