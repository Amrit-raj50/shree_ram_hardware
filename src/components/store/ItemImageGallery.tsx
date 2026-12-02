"use client";

import { useState } from "react";
import Image from "next/image";
import { Package } from "lucide-react";

export function ItemImageGallery({
  images,
  itemName,
}: {
  images: string[];
  itemName: string;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div className="aspect-square w-full rounded-2xl border border-slate-200 bg-slate-100 flex flex-col items-center justify-center text-slate-400 gap-2">
        <Package className="h-14 w-14" />
        <span className="text-sm font-medium">No photo uploaded yet</span>
      </div>
    );
  }

  const activeSrc = images[selectedIndex] ?? images[0];

  return (
    <div className="space-y-3">
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <Image
          src={activeSrc}
          alt={itemName}
          fill
          priority
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-contain p-2"
        />
      </div>

      {images.length > 1 ? (
        <div className="grid grid-cols-4 gap-2.5">
          {images.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={`relative aspect-square overflow-hidden rounded-xl border-2 bg-white transition-all ${
                idx === selectedIndex
                  ? "border-slate-900 ring-2 ring-slate-900/10"
                  : "border-slate-200 hover:border-slate-400"
              }`}
              aria-label={`View photo ${idx + 1} of ${itemName}`}
            >
              <Image
                src={url}
                alt={`${itemName} photo ${idx + 1}`}
                fill
                sizes="120px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
