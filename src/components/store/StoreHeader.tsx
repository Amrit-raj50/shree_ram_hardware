import Link from "next/link";
import Image from "next/image";
import { MapPin, Phone, Search } from "lucide-react";
import { SHOP_NAME } from "@/lib/constants";
import { formatTelHref } from "@/lib/contact";
import type { PublicSettings } from "@/lib/public-data";

export function StoreHeader({ settings }: { settings: PublicSettings }) {
  const telHref = formatTelHref(settings.phone);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-3 min-w-0">
          {settings.logoUrl ? (
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white">
              <Image
                src={settings.logoUrl}
                alt={SHOP_NAME}
                fill
                sizes="40px"
                className="object-contain"
              />
            </div>
          ) : null}
          <div className="min-w-0">
            <span className="block font-bold text-lg sm:text-xl tracking-tight text-slate-900 truncate">
              {SHOP_NAME}
            </span>
            {settings.shopNameHindi ? (
              <span className="block text-xs text-slate-600 truncate">
                {settings.shopNameHindi}
              </span>
            ) : null}
          </div>
        </Link>

        <nav
          aria-label="Main navigation"
          className="flex items-center gap-1 sm:gap-2 text-sm font-semibold"
        >
          <Link
            href="/"
            className="rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            Home
          </Link>
          <Link
            href="/items"
            className="rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            Catalog
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <MapPin className="h-4 w-4 text-amber-600 hidden sm:inline" />
            Contact
          </Link>
          {telHref ? (
            <a
              href={telHref}
              className="hidden md:inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-white hover:bg-slate-800 transition-colors"
            >
              <Phone className="h-4 w-4" />
              Call Shop
            </a>
          ) : null}
        </nav>

        <form
          action="/items"
          method="get"
          className="w-full sm:w-auto sm:min-w-[260px] md:min-w-[300px] order-last sm:order-none"
        >
          <div className="relative flex items-center">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="search"
              name="q"
              placeholder="Search hardware, tools, pipes..."
              aria-label="Search items"
              className="w-full h-10 rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-16 text-sm text-slate-900 placeholder:text-slate-500 focus:bg-white focus:border-slate-900 focus:outline-hidden"
            />
            <button
              type="submit"
              className="absolute right-1.5 rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Find
            </button>
          </div>
        </form>
      </div>
    </header>
  );
}
