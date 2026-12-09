import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  Clock,
  ExternalLink,
  Layers,
  MapPin,
  MessageCircle,
  Package,
  Phone,
} from "lucide-react";
import { ItemCard } from "@/components/store/ItemCard";
import { SHOP_NAME } from "@/lib/constants";
import {
  formatTelHref,
  formatWhatsAppHref,
  isPlaceholderValue,
} from "@/lib/contact";
import {
  getFeaturedPublicItems,
  getPublicCategories,
  getPublicSettings,
} from "@/lib/public-data";

export const metadata: Metadata = {
  title: {
    absolute: `${SHOP_NAME} | Hardware, Tools & Plumbing Store in Godda`,
  },
  description: `Browse available tools, hardware, plumbing, electrical, and building supplies at ${SHOP_NAME}, Dumuhi Chowk, Godda, Jharkhand 814133.`,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: `${SHOP_NAME} | Hardware Store in Godda, Jharkhand`,
    description: `Browse available products and stock status at ${SHOP_NAME}, Dumuhi Chowk, Godda, Jharkhand.`,
    siteName: SHOP_NAME,
    type: "website",
  },
};

async function HomeContent() {
  const [settings, categories, featuredItems] = await Promise.all([
    getPublicSettings(),
    getPublicCategories(),
    getFeaturedPublicItems(8),
  ]);

  const telHref = formatTelHref(settings.phone);
  const waHref = formatWhatsAppHref(settings.whatsappNumber);
  const hasTagline = !isPlaceholderValue(settings.tagline);
  const hasAddress = !isPlaceholderValue(settings.address);
  const hasHours = !isPlaceholderValue(settings.openingHours);
  const hasMapLink = Boolean(settings.mapLink?.trim());

  const visibleCategories = categories.filter((c) => c.itemCount > 0);
  const categoryList = visibleCategories.length > 0 ? visibleCategories : categories;

  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className="border-b border-slate-200 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 text-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16 space-y-6">
          <div className="max-w-2xl space-y-3">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight">
              {SHOP_NAME}
            </h1>
            {settings.shopNameHindi ? (
              <p className="text-lg font-medium text-amber-300">
                {settings.shopNameHindi}
              </p>
            ) : null}
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
              {hasTagline
                ? settings.tagline
                : "Check item availability, specifications, and prices before visiting the shop."}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/items"
              className="min-h-12 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm sm:text-base font-bold text-slate-950 hover:bg-amber-400 transition-colors"
            >
              Browse All Items
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/contact"
              className="min-h-12 inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800/70 px-5 py-3 text-sm sm:text-base font-semibold text-white hover:bg-slate-800 transition-colors"
            >
              <MapPin className="h-4 w-4 text-amber-400" />
              Contact &amp; Visit Shop
            </Link>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-6xl px-4 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              Shop by Category
            </h2>
            <p className="text-sm text-slate-600">
              Tap a category to filter available items.
            </p>
          </div>
          <Link
            href="/items"
            className="text-sm font-semibold text-amber-700 hover:text-amber-800 inline-flex items-center gap-1"
          >
            All items
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {categoryList.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            Categories will appear here once added in the admin portal.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {categoryList.map((cat) => (
              <Link
                key={cat.id}
                href={`/items?category=${encodeURIComponent(cat.slug)}`}
                className="group rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 hover:border-amber-400 hover:shadow-sm transition-all flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <h3 className="font-semibold text-sm sm:text-base text-slate-900 group-hover:text-amber-700 truncate">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {cat.itemCount} item{cat.itemCount === 1 ? "" : "s"}
                  </p>
                </div>
                <Layers className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Featured / New Items */}
      <section className="mx-auto max-w-6xl px-4 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              Latest in Stock
            </h2>
            <p className="text-sm text-slate-600">
              Recently updated items from {SHOP_NAME}.
            </p>
          </div>
          <Link
            href="/items"
            className="text-sm font-semibold text-amber-700 hover:text-amber-800 inline-flex items-center gap-1"
          >
            View catalog
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {featuredItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
            <Package className="mx-auto h-10 w-10 text-slate-400" />
            <p className="font-semibold text-slate-800">
              No published items yet
            </p>
            <p className="text-sm text-slate-500">
              Published products added by the shop owner will show up here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {featuredItems.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* Contact / Location Block */}
      <section className="mx-auto max-w-6xl px-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              Visit {SHOP_NAME}
            </h2>
            <div className="space-y-2 text-sm text-slate-700">
              <p className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  {hasAddress
                    ? settings.address
                    : "Shop address placeholder — update in Admin Settings."}
                </span>
              </p>
              <p className="flex items-start gap-2.5">
                <Clock className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  {hasHours
                    ? settings.openingHours
                    : "Opening hours placeholder — update in Admin Settings."}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 md:justify-end">
            {telHref ? (
              <a
                href={telHref}
                className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <Phone className="h-4 w-4" />
                Call Shop
              </a>
            ) : null}
            {waHref ? (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
            ) : null}
            {hasMapLink ? (
              <a
                href={settings.mapLink}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-11 inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Directions
                <ExternalLink className="h-4 w-4" />
              </a>
            ) : (
              <Link
                href="/contact"
                className="min-h-11 inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Contact Details
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-slate-500">
          Loading {SHOP_NAME}...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
