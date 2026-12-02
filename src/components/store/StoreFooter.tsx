import Link from "next/link";
import { Clock, MapPin, MessageCircle, Phone } from "lucide-react";
import { SHOP_NAME } from "@/lib/constants";
import {
  formatTelHref,
  formatWhatsAppHref,
  isPlaceholderValue,
} from "@/lib/contact";
import type { PublicSettings } from "@/lib/public-data";

export function StoreFooter({ settings }: { settings: PublicSettings }) {
  const telHref = formatTelHref(settings.phone);
  const waHref = formatWhatsAppHref(settings.whatsappNumber);
  const hasAddress = !isPlaceholderValue(settings.address);
  const hasHours = !isPlaceholderValue(settings.openingHours);

  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-200 mt-14">
      <div className="mx-auto max-w-6xl px-4 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="space-y-2">
          <h2 className="text-lg font-bold text-white">{SHOP_NAME}</h2>
          {settings.shopNameHindi ? (
            <p className="text-sm text-slate-300">{settings.shopNameHindi}</p>
          ) : null}
          {!isPlaceholderValue(settings.tagline) ? (
            <p className="text-sm text-slate-400 leading-relaxed">
              {settings.tagline}
            </p>
          ) : (
            <p className="text-xs text-slate-400">
              Browse available hardware items and check stock before visiting.
            </p>
          )}
        </div>

        <div className="space-y-2.5 text-sm">
          <h3 className="font-semibold text-white">Visit &amp; Hours</h3>
          <p className="flex items-start gap-2 text-slate-300">
            <MapPin className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              {hasAddress
                ? settings.address
                : "Shop address not updated yet — contact owner in shop."}
            </span>
          </p>
          <p className="flex items-start gap-2 text-slate-300">
            <Clock className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              {hasHours
                ? settings.openingHours
                : "Opening hours will be updated soon."}
            </span>
          </p>
        </div>

        <div className="space-y-3 text-sm">
          <h3 className="font-semibold text-white">Quick Links &amp; Contact</h3>
          <div className="flex flex-wrap gap-3 text-slate-300">
            <Link href="/" className="hover:text-white underline-offset-4 hover:underline">
              Home
            </Link>
            <Link href="/items" className="hover:text-white underline-offset-4 hover:underline">
              Browse Catalog
            </Link>
            <Link href="/contact" className="hover:text-white underline-offset-4 hover:underline">
              Contact / Visit
            </Link>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {telHref ? (
              <a
                href={telHref}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700"
              >
                <Phone className="h-3.5 w-3.5 text-amber-400" />
                {settings.phone}
              </a>
            ) : null}
            {waHref ? (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            ) : null}
          </div>
        </div>
      </div>

      <div className="border-t border-slate-800 px-4 py-4 text-center text-xs text-slate-400">
        {SHOP_NAME}
      </div>
    </footer>
  );
}
