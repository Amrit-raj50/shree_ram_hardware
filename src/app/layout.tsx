import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SHOP_NAME } from "@/lib/constants";
import { getSiteUrl } from "@/lib/contact";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: `${SHOP_NAME} | Hardware & Tools Store in Godda, Jharkhand`,
    template: `%s | ${SHOP_NAME}`,
  },
  description: `${SHOP_NAME} at Dumuhi Chowk, Godda, Jharkhand (814133) — shop hand tools, power tools, plumbing, electrical, fasteners, and building hardware.`,
  keywords: [
    "Shree Ram Hardware",
    "hardware store Godda",
    "hardware shop Dumuhi Chowk",
    "tools shop Godda Jharkhand",
    "plumbing electrical hardware 814133",
    "building materials Godda",
  ],
  openGraph: {
    title: `${SHOP_NAME} | Godda, Jharkhand`,
    description: `Browse available tools, plumbing, electrical, and hardware supplies at ${SHOP_NAME}, Dumuhi Chowk, Godda, Jharkhand 814133.`,
    siteName: SHOP_NAME,
    locale: "en_IN",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-slate-50 text-slate-900 font-sans">
        {children}
      </body>
    </html>
  );
}
