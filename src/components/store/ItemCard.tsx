import Image from "next/image";
import Link from "next/link";
import { Package } from "lucide-react";
import type { PublicItem } from "@/lib/public-data";
import { AvailabilityBadge } from "./AvailabilityBadge";

export function ItemCard({ item }: { item: PublicItem }) {
  const primaryImage = item.images[0];
  const hasNumericPrice = !item.priceOnRequest && item.price !== null;
  const showMrp =
    hasNumericPrice &&
    item.mrp !== null &&
    item.price !== null &&
    item.mrp > item.price;

  return (
    <Link
      href={`/items/${item.slug}`}
      className="group flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden transition-all hover:border-slate-300 hover:shadow-md"
    >
      <div className="relative aspect-4/3 w-full bg-slate-100 overflow-hidden">
        {primaryImage ? (
          <Image
            src={primaryImage}
            alt={item.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center text-slate-400 gap-1">
            <Package className="h-8 w-8" />
            <span className="text-[11px] font-medium">No photo</span>
          </div>
        )}
      </div>

      <div className="flex-1 p-3.5 sm:p-4 flex flex-col justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500">
            <span className="truncate">
              {item.category?.name ?? "Hardware"}
            </span>
            {item.brand ? (
              <span className="truncate text-slate-600">{item.brand}</span>
            ) : null}
          </div>

          <h3 className="font-semibold text-sm sm:text-base text-slate-900 line-clamp-2 group-hover:text-amber-700 transition-colors">
            {item.name}
          </h3>
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline flex-wrap gap-1.5">
            {hasNumericPrice && item.price !== null ? (
              <>
                <span className="text-base sm:text-lg font-bold text-slate-900">
                  ₹{item.price.toLocaleString("en-IN")}
                </span>
                {showMrp && item.mrp !== null ? (
                  <span className="text-xs text-slate-400 line-through">
                    ₹{item.mrp.toLocaleString("en-IN")}
                  </span>
                ) : null}
                <span className="text-xs text-slate-500">/ {item.unit}</span>
              </>
            ) : (
              <span className="text-sm font-semibold text-amber-800">
                Ask in shop
                <span className="text-xs font-normal text-slate-500">
                  {" "}
                  / {item.unit}
                </span>
              </span>
            )}
          </div>

          <AvailabilityBadge
            availability={item.availability}
            exactStock={item.exactStock}
            unit={item.unit}
          />
        </div>
      </div>
    </Link>
  );
}
