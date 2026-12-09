import { SHOP_NAME } from "./constants";
import { getSiteUrl, isPlaceholderValue } from "./contact";
import type { PublicItem, PublicSettings } from "./public-data";

function formatE164Phone(phone: string): string | undefined {
  if (isPlaceholderValue(phone)) return undefined;
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) {
    return `+91${digits.slice(1)}`;
  }
  if (digits.length >= 7) return `+${digits}`;
  return undefined;
}

export function buildGoogleMapsUrls(settings: PublicSettings): {
  directionsUrl: string | null;
  embedUrl: string | null;
} {
  const customMapLink = settings.mapLink?.trim();
  const hasAddress = !isPlaceholderValue(settings.address);

  if (!customMapLink && !hasAddress) {
    return { directionsUrl: null, embedUrl: null };
  }

  const query = hasAddress
    ? `${settings.shopName || SHOP_NAME}, ${settings.address}`
    : settings.shopName || SHOP_NAME;
  const encodedQuery = encodeURIComponent(query);

  return {
    directionsUrl:
      customMapLink || `https://www.google.com/maps/search/?api=1&query=${encodedQuery}`,
    embedUrl: `https://www.google.com/maps?q=${encodedQuery}&output=embed`,
  };
}

export function buildLocalBusinessJsonLd(settings: PublicSettings) {
  const siteUrl = getSiteUrl();
  const hasAddress = !isPlaceholderValue(settings.address);
  const hasHours = !isPlaceholderValue(settings.openingHours);
  const hasTagline = !isPlaceholderValue(settings.tagline);
  const telephone = formatE164Phone(settings.phone);
  const { directionsUrl } = buildGoogleMapsUrls(settings);

  const postalCodeMatch = hasAddress
    ? settings.address.match(/\b(\d{6})\b/)
    : null;

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "HardwareStore",
    "@id": `${siteUrl}/#hardware-store`,
    name: settings.shopName || SHOP_NAME,
    url: siteUrl,
    description: hasTagline
      ? settings.tagline
      : `${settings.shopName || SHOP_NAME} — Hardware, tools, plumbing, electrical, and building supplies in Godda, Jharkhand.`,
    priceRange: "₹₹",
    currenciesAccepted: "INR",
    paymentAccepted: "Cash, UPI",
    areaServed: {
      "@type": "City",
      name: "Godda",
      containedInPlace: {
        "@type": "State",
        name: "Jharkhand",
      },
    },
  };

  if (settings.shopNameHindi?.trim()) {
    data.alternateName = settings.shopNameHindi.trim();
  }

  if (telephone) {
    data.telephone = telephone;
  }

  if (hasAddress) {
    data.address = {
      "@type": "PostalAddress",
      streetAddress: settings.address.trim(),
      addressLocality: "Godda",
      addressRegion: "JH",
      ...(postalCodeMatch ? { postalCode: postalCodeMatch[1] } : {}),
      addressCountry: "IN",
    };
  }

  if (hasHours) {
    data.openingHours = settings.openingHours.trim();
  }

  if (directionsUrl) {
    data.hasMap = directionsUrl;
  }

  if (settings.logoUrl?.trim()) {
    data.image = settings.logoUrl.trim();
  }

  return data;
}

const SCHEMA_AVAILABILITY: Record<PublicItem["availability"], string> = {
  in_stock: "https://schema.org/InStock",
  low_stock: "https://schema.org/LimitedAvailability",
  out_of_stock: "https://schema.org/OutOfStock",
};

export function buildProductJsonLd(
  item: PublicItem,
  settings: PublicSettings
) {
  const siteUrl = getSiteUrl();
  const itemUrl = `${siteUrl}/items/${item.slug}`;

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: item.name,
    url: itemUrl,
    description:
      item.description?.trim() ||
      `${item.name} available at ${settings.shopName || SHOP_NAME}.`,
    ...(item.category?.name ? { category: item.category.name } : {}),
    offers: {
      "@type": "Offer",
      url: itemUrl,
      priceCurrency: "INR",
      availability: SCHEMA_AVAILABILITY[item.availability],
      ...(item.price !== null && !item.priceOnRequest
        ? { price: item.price }
        : {}),
      seller: {
        "@type": "HardwareStore",
        name: settings.shopName || SHOP_NAME,
      },
    },
  };

  if (item.brand?.trim()) {
    data.brand = {
      "@type": "Brand",
      name: item.brand.trim(),
    };
  }

  if (item.images.length > 0) {
    data.image = item.images.map((img) =>
      img.startsWith("http") ? img : `${siteUrl}${img}`
    );
  }

  return data;
}

export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
