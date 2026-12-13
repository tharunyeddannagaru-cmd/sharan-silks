# SHARAN SILKS – Pure Silk Sarees E-Commerce & Admin Platform

A full-stack luxury Indian silk saree e-commerce platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase (PostgreSQL, Auth, Storage, RLS)**, **Razorpay**, **Meta WhatsApp Business Cloud API**, and **PDFKit**.

## Key Features

- **Customer Storefront (`/`)**: Luxury Deep Burgundy (`#350B0D`) & Antique Gold (`#C69A50`) visual identity featuring all 11 homepage sections, 5-step DB-backed AI Silk Stylist (`/ai-stylist`), dynamic catalog filtering (`/collections`), product detail galleries (`/products/[slug]`), persistent cart (`/cart`), Razorpay + COD checkout (`/checkout`), and customer account portal (`/account`).
- **Admin Dashboard (`/admin`)**: Role-protected management suite covering KPI overview, Recharts sales analytics, product & variant CRUD with Supabase Storage uploads, categories, order lifecycle & courier tracking, customers, inventory audit ledger, Razorpay refunds, coupons, homepage CMS, verified review moderation, newsletter export, WhatsApp & Email settings, PDF invoice registry, CSV reports, and store/RBAC settings.
- **Database Security**: 28 PostgreSQL tables with strict Row Level Security (`supabase/migrations/`), atomic inventory deduction/restock RPCs, server-side Razorpay HMAC verification, and role-gated `/admin` proxy middleware (`src/proxy.ts`).

## Local Development

```bash
cp .env.example .env.local
# Populate Supabase, Razorpay, and WhatsApp environment variables
npm install
npm run dev
```

## Verification Scripts

```bash
npm run typecheck
npm test
npm run build
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for complete Supabase migration, Razorpay webhook, WhatsApp template, and Vercel deployment instructions.
