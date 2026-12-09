# Shree Ram Hardware

A full-stack hardware store catalog and inventory management web application built with **Next.js 16 (App Router + Turbopack)**, **MongoDB**, and **Tailwind CSS**. Features a public storefront for browsing products with direct Call / WhatsApp enquiry links and a protected single-owner admin dashboard for managing items, categories, and store settings.

**Live Site:** [https://shree-ram-hardware.vercel.app](https://shree-ram-hardware.vercel.app)

---

## Features

### Public Storefront
- **Home & Featured Catalog** (`/`): Highlights store info, categories, and featured hardware products.
- **Filterable Catalog** (`/items`): Search, filter by category/availability, and browse all listed products.
- **Product Detail Pages** (`/items/[slug]`): Image gallery, pricing/availability badge, specifications, and one-tap **WhatsApp** or **Call** enquiry pre-filled with the product name.
- **Contact Page** (`/contact`): Store address, hours, phone, and WhatsApp links managed from admin settings.
- **SEO & Metadata**: Dynamic `sitemap.xml` and `robots.txt`, plus `noindex, nofollow` headers on `/admin/*`.

### Admin Dashboard (`/admin`)
- **Authentication** (`/admin/login`): JWT session cookies (`jose`) with `bcryptjs` password verification, rate-limited login (`src/lib/rate-limit.ts`), and route protection via `src/proxy.ts`.
- **Dashboard & Items** (`/admin`, `/admin/items`): Create, edit, duplicate, and delete products (`/admin/items/new`, `/admin/items/[id]/edit`).
- **Categories** (`/admin/categories`): Create, edit, delete, and drag/reorder product categories.
- **Store Settings** (`/admin/settings`): Manage shop contact details, WhatsApp number, address, and storefront settings.
- **Image Uploads** (`/api/admin/upload`): Cloudinary integration for product image hosting.

---

## Tech Stack

- **Framework:** Next.js 16.4.6 (App Router, Turbopack, Cache Components, Partial Prefetching)
- **UI:** React 19, Tailwind CSS v4, Lucide React
- **Database:** MongoDB with Mongoose
- **Validation & Security:** Zod, `jose` (JWT), `bcryptjs`, security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`)
- **Media:** Cloudinary

---

## Getting Started

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env.local` and fill in your values:
```bash
cp .env.example .env.local
```

Generate a bcrypt hash for your admin password (the script prints the escaped line ready for `.env.local`):
```bash
npm run hash-password -- "your-strong-password"
```

Generate a random `AUTH_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### 3. Seed the database (optional)
```bash
npm run seed
npm run seed:products
```

### 4. Run the development server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production bundle |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run seed` | Seed initial categories and settings |
| `npm run seed:products` | Seed sample hardware products |
| `npm run hash-password` | Generate a bcrypt password hash for `ADMIN_PASSWORD_HASH` |

---

## Environment Variables

| Variable | Description |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `ADMIN_EMAIL` | Single-owner admin login email |
| `ADMIN_PASSWORD_HASH` | Bcrypt hash of the admin password (escape `$` as `\$` in `.env.local`) |
| `AUTH_SECRET` | Random secret (at least 32 characters) for signing session tokens |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for image uploads |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `NEXT_PUBLIC_SITE_URL` | Public base URL used for SEO metadata & sitemap |

---

## Project Structure

```text
├── public/products/         # Local product images for seeded catalog
├── src/
│   ├── app/
│   │   ├── (public)/        # Public storefront pages (/, /items, /items/[slug], /contact)
│   │   ├── admin/           # Admin login & protected dashboard pages
│   │   ├── api/admin/       # Protected admin API routes & auth endpoints
│   │   ├── robots.ts        # Dynamic robots.txt
│   │   └── sitemap.ts       # Dynamic sitemap.xml
│   ├── components/
│   │   ├── admin/           # Admin UI components (forms, tables, uploader, toast)
│   │   └── store/           # Storefront UI components (header, footer, cards, filters)
│   ├── lib/                 # DB connection, auth, validators, data loaders, helpers
│   ├── models/              # Mongoose models (Category, Item, Settings)
│   ├── scripts/             # Database seeding & password hashing scripts
│   └── proxy.ts             # Request proxy / route protection
└── .env.example             # Environment variable template
```

---

## Deployment

Deployed on **Vercel** with automatic production deployments connected to the `master` branch on GitHub.
