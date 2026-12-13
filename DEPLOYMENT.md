# SHARAN SILKS – Deployment & Integration Guide

This guide covers everything needed to take **SHARAN SILKS – PURE SILK SAREES** to production on **Vercel** + **Supabase** + **Razorpay** + **Meta WhatsApp Business Cloud API**.

---

## 1. Environment Variables

Copy `.env.example` to `.env.local` for local development, and configure the same keys in **Vercel → Project Settings → Environment Variables**. Never commit `.env.local` or secrets to Git.

| Variable | Visibility | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public | Canonical site URL (e.g. `https://sharansilks.com`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase Anonymous Key (safe for browser with RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server Only** | Used strictly in server API routes & webhooks |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Public | Razorpay Key ID (`rzp_test_...` or `rzp_live_...`) |
| `RAZORPAY_KEY_SECRET` | **Server Only** | Used for server order creation, HMAC verification, and refunds |
| `RAZORPAY_WEBHOOK_SECRET` | **Server Only** | Verifies `X-Razorpay-Signature` on `/api/payments/razorpay/webhook` |
| `WHATSAPP_API_VERSION` | Server | Meta Graph API version (default `v21.0`) |
| `WHATSAPP_PHONE_NUMBER_ID` | Server | Meta WhatsApp Business Phone Number ID |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | Server | Meta WABA ID |
| `WHATSAPP_ACCESS_TOKEN` | **Server Only** | Permanent System User token for Meta Graph API |
| `WHATSAPP_WEBHOOK_VERIFY_TOKEN` | Server | Custom verify token configured in Meta Webhooks |
| `WHATSAPP_APP_SECRET` | **Server Only** | Meta App Secret for `X-Hub-Signature-256` verification |
| `WHATSAPP_SELLER_ALERT_PHONE` | Server | Seller WhatsApp alert number (`91XXXXXXXXXX`) |

---

## 2. Supabase Database & Storage Setup

1. Create a new Supabase project.
2. Open **Supabase SQL Editor** and execute the four migration files in exact numerical order:
   - `supabase/migrations/0001_initial_schema.sql` (28 tables, triggers, sequences, and `handle_new_user()` auth hook)
   - `supabase/migrations/0002_rls_and_storage.sql` (Row Level Security policies, `is_admin()`, `get_public_store_settings()`, and `product-images`, `banners`, `invoices` storage buckets)
   - `supabase/migrations/0003_atomic_rpc_and_taxonomy.sql` (atomic `adjust_inventory_stock` RPC, default silk/occasion categories, and hero banner defaults)
   - `supabase/migrations/0004_admin_panel_extensions.sql` (saree attributes, 12-stage order workflow, granular RBAC roles, Homepage/AI Stylist/Legacy CMS JSONB fields)
3. **Authentication Setup**:
   - In **Supabase → Authentication → URL Configuration**, add:
     - Site URL: `https://your-domain.com`
     - Redirect URLs: `https://your-domain.com/auth/callback` and `https://your-domain.com/auth/reset-password`
   - Ensure Email Confirmation is enabled so customer `email_verified` works end to end.
4. **Promote Your First Super Admin**:
   - Register a user via `/auth/register` (or create one in Supabase Auth).
   - Run this SQL in Supabase SQL Editor (replacing the email):
     ```sql
     INSERT INTO public.user_roles (user_id, role, is_active)
     SELECT id, 'super_admin', TRUE
     FROM public.profiles
     WHERE email = 'admin@yourdomain.com'
     ON CONFLICT (user_id, role) DO UPDATE SET is_active = TRUE;
     ```
   - Sign in at `/admin/login`.

---

## 3. Razorpay Configuration

1. Generate Test / Live API keys in **Razorpay Dashboard → Settings → API Keys**.
2. Set `NEXT_PUBLIC_RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
3. Configure a Webhook in **Razorpay Dashboard → Webhooks**:
   - **Webhook URL**: `https://your-domain.com/api/payments/razorpay/webhook`
   - **Secret**: Set to match `RAZORPAY_WEBHOOK_SECRET`
   - **Active Events**: `payment.captured`, `payment.failed`, `refund.processed`
4. Switch between Test and Live mode in **Admin → Admin Settings → Razorpay Environment Mode** alongside updating the keys.

---

## 4. Meta WhatsApp Business Cloud API Configuration

1. In **Meta for Developers → WhatsApp → API Setup**, obtain your `Phone Number ID`, `WABA ID`, and generate a permanent System User Access Token (`WHATSAPP_ACCESS_TOKEN`).
2. Configure the Webhook:
   - **Callback URL**: `https://your-domain.com/api/whatsapp/webhook`
   - **Verify Token**: Must match `WHATSAPP_WEBHOOK_VERIFY_TOKEN`
   - **Subscribed Fields**: `messages` (delivers `sent`, `delivered`, `read`, `failed` status updates into the `notifications` table)
3. Create & approve message templates matching the names configured in **Admin → WhatsApp & Email**:
   - `sharan_order_confirmed` (4 body params: customer name, order #, total, payment method)
   - `sharan_payment_confirmed` (4 body params: customer name, order #, total, Razorpay payment ID)
   - `sharan_order_processing` (3 body params: customer name, order #, status)
   - `sharan_order_shipped` (4 body params: customer name, order #, courier, tracking #)
   - `sharan_out_for_delivery` (3 body params: customer name, order #, status)
   - `sharan_order_delivered` (3 body params: customer name, order #, status)
   - `sharan_refund_updated` (4 body params: customer name, order #, refund amount, status)
   - `sharan_seller_new_order` (6 body params: order #, customer contact, items, total, payment status, city/state)

---

## 5. Business, GST & Store Settings

- Visit `/admin/settings` after signing in as an admin to configure:
  - Legal business name, address, support phone/WhatsApp/email
  - GSTIN (leave blank if not applicable — invoices only display GSTIN when configured)
  - Shipping thresholds, standard/express shipping fees, default GST rate, and COD order limits

---

## 6. Deploying to Vercel

1. Push your repository to GitHub/GitLab/Bitbucket (ensuring `.env.local` is ignored).
2. Import the repository in **Vercel** (Next.js preset).
3. Add all environment variables from `.env.example`.
4. Deploy. Vercel runs `npm run build` automatically and serves both the customer storefront and `/admin` + Node.js API routes (including PDFKit invoice streaming).
