import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { SHOP_NAME } from "@/lib/constants";
import {
  formatTelHref,
  formatWhatsAppHref,
  isPlaceholderValue,
} from "@/lib/contact";
import { getPublicSettings } from "@/lib/public-data";
import { buildGoogleMapsUrls } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Contact & Visit — Godda, Jharkhand",
  description: `Visit ${SHOP_NAME} at Dumuhi Chowk, Godda, Jharkhand 814133. Check opening hours, phone, WhatsApp, and Google Maps directions.`,
  alternates: {
    canonical: "/contact",
  },
  openGraph: {
    title: `Contact & Visit | ${SHOP_NAME}`,
    description: `Address, opening hours, phone, WhatsApp, and Google Maps directions for ${SHOP_NAME} in Godda, Jharkhand.`,
    siteName: SHOP_NAME,
    type: "website",
  },
};

async function ContactContent() {
  const settings = await getPublicSettings();

  const telHref = formatTelHref(settings.phone);
  const waHref = formatWhatsAppHref(settings.whatsappNumber);
  const hasAddress = !isPlaceholderValue(settings.address);
  const hasHours = !isPlaceholderValue(settings.openingHours);
  const hasPhone = !isPlaceholderValue(settings.phone);
  const hasWhatsApp = !isPlaceholderValue(settings.whatsappNumber);
  const { directionsUrl, embedUrl } = buildGoogleMapsUrls(settings);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12 space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Contact &amp; Visit {SHOP_NAME}
        </h1>
        {settings.shopNameHindi ? (
          <p className="text-base font-medium text-amber-700">
            {settings.shopNameHindi}
          </p>
        ) : null}
        <p className="text-sm text-slate-600">
          Call, message on WhatsApp, or visit the shop directly for bulk
          enquiries and item availability.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <MapPin className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Shop Address</h2>
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {hasAddress
              ? settings.address
              : "[Placeholder: Shop address has not been added yet.]"}
          </p>
          {directionsUrl ? (
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Open in Google Maps
              <ExternalLink className="h-4 w-4" />
            </a>
          ) : null}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <Clock className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Opening Hours</h2>
          <p className="text-sm text-slate-700 leading-relaxed">
            {hasHours
              ? settings.openingHours
              : "[Placeholder: Opening hours have not been added yet.]"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-800">
            <Phone className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Phone</h2>
          <p className="text-sm text-slate-700">
            {hasPhone
              ? settings.phone
              : "[Placeholder: Phone number has not been added yet.]"}
          </p>
          {telHref ? (
            <a
              href={telHref}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Phone className="h-4 w-4" />
              Call Now
            </a>
          ) : null}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
            <MessageCircle className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">WhatsApp</h2>
          <p className="text-sm text-slate-700">
            {hasWhatsApp
              ? settings.whatsappNumber
              : "[Placeholder: WhatsApp number has not been added yet.]"}
          </p>
          {waHref ? (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              Message on WhatsApp
            </a>
          ) : null}
        </div>
      </div>

      {embedUrl ? (
        <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Find Us on Google Maps
              </h2>
              {hasAddress ? (
                <p className="text-xs sm:text-sm text-slate-600">
                  {settings.address}
                </p>
              ) : null}
            </div>
            {directionsUrl ? (
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-amber-700"
              >
                Get Directions
                <ExternalLink className="h-4 w-4" />
              </a>
            ) : null}
          </div>
          <div className="aspect-[16/9] w-full bg-slate-100">
            <iframe
              title={`${SHOP_NAME} Google Map`}
              src={embedUrl}
              className="h-full w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </section>
      ) : null}

      <div className="pt-2">
        <Link
          href="/items"
          className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          Browse Product Catalog
        </Link>
      </div>
    </div>
  );
}

export default function ContactPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-10 text-sm text-slate-500">
          Loading contact details...
        </div>
      }
    >
      <ContactContent />
    </Suspense>
  );
}
