-- ============================================================================
-- SHARAN SILKS – ADMIN PANEL EXTENSIONS (REVERSIBLE / NON-BREAKING)
-- Reuses all 28 existing tables and adds only missing admin columns & RBAC roles
-- ============================================================================

-- 1. Expand user_roles allowed values for granular admin RBAC
ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_role_check;
ALTER TABLE public.user_roles
  ADD CONSTRAINT user_roles_role_check
  CHECK (role IN (
    'customer',
    'staff',
    'customer_support',
    'inventory_manager',
    'order_manager',
    'product_manager',
    'manager',
    'admin',
    'super_admin'
  ));

-- Update is_admin() to recognize all admin-level RBAC roles
CREATE OR REPLACE FUNCTION public.is_admin(check_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = check_user_id
      AND ur.is_active = TRUE
      AND ur.role IN (
        'staff',
        'customer_support',
        'inventory_manager',
        'order_manager',
        'product_manager',
        'manager',
        'admin',
        'super_admin'
      )
  );
$$;

-- 2. Expand orders.order_status to support the complete 12-stage workflow
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_order_status_check;
ALTER TABLE public.orders
  ADD CONSTRAINT orders_order_status_check
  CHECK (order_status IN (
    'pending',
    'payment_pending',
    'confirmed',
    'processing',
    'quality_check',
    'packed',
    'shipped',
    'out_for_delivery',
    'delivered',
    'cancelled',
    'returned',
    'refunded'
  ));

-- 3. Add saree-specific attributes to products
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS weaving_technique TEXT,
  ADD COLUMN IF NOT EXISTS border_design TEXT,
  ADD COLUMN IF NOT EXISTS blouse_details TEXT,
  ADD COLUMN IF NOT EXISTS collection_name TEXT,
  ADD COLUMN IF NOT EXISTS dimensions_text TEXT DEFAULT '6.2 meters (with unstitched blouse piece)',
  ADD COLUMN IF NOT EXISTS is_best_seller BOOLEAN NOT NULL DEFAULT FALSE;

-- 4. Add SEO fields to categories (reused for Collections, Occasions, and Categories)
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS seo_title TEXT,
  ADD COLUMN IF NOT EXISTS seo_description TEXT;

-- 5. Expand coupons for product/category/customer eligibility & offer tags
ALTER TABLE public.coupons
  ADD COLUMN IF NOT EXISTS offer_tag TEXT DEFAULT 'general',
  ADD COLUMN IF NOT EXISTS customer_eligibility TEXT DEFAULT 'all',
  ADD COLUMN IF NOT EXISTS applicable_product_ids UUID[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS applicable_category_ids UUID[] NOT NULL DEFAULT '{}';

-- 6. Expand admin_activity_logs with module, previous_value, updated_value
ALTER TABLE public.admin_activity_logs
  ADD COLUMN IF NOT EXISTS module TEXT,
  ADD COLUMN IF NOT EXISTS previous_value JSONB,
  ADD COLUMN IF NOT EXISTS updated_value JSONB;

-- 7. Expand store_settings for complete Homepage CMS, AI Stylist, Legacy, Shipping & SEO
ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS cms_config JSONB NOT NULL DEFAULT '{
    "announcement_visible": true,
    "announcement_promo_text": "",
    "nav_links": [
      {"label":"Home","href":"/","visible":true},
      {"label":"Pure Silks","href":"/collections","visible":true},
      {"label":"Collections","href":"/collections","visible":true},
      {"label":"New Arrivals","href":"/collections?newArrivals=true","visible":true},
      {"label":"Our Legacy","href":"/our-legacy","visible":true},
      {"label":"AI Stylist","href":"/ai-stylist","visible":true}
    ],
    "ai_stylist_banner": {
      "enabled": true,
      "heading": "NOT SURE WHICH SILK SPEAKS FOR YOU?",
      "description": "Answer a few simple questions and our AI will find the perfect saree for you.",
      "cta_label": "FIND MY SAREE NOW",
      "cta_href": "/ai-stylist",
      "image_url": ""
    },
    "looms_section": {
      "eyebrow": "OUR PRIDE",
      "heading": "FROM OUR LOOMS",
      "description": "Every saree is crafted with pure silk, traditional techniques and a promise of unmatched quality—passing through master weavers from raw yarn to your doorstep.",
      "video_url": "",
      "thumbnail_url": "/images/looms-weaving.jpg",
      "cta_label": "DISCOVER OUR PROCESS",
      "cta_href": "/our-legacy"
    },
    "legacy_section": {
      "eyebrow": "OUR LEGACY",
      "heading": "HIS VALUES STILL GUIDE OUR LOOM.",
      "description": "Built on honesty, hard work, and a passion for pure silk, our journey continues with the same values today—bridging generational master weavers with timeless Indian traditions.",
      "cta_label": "READ OUR STORY",
      "cta_href": "/our-legacy",
      "image_url": "",
      "stats": {
        "years_tradition": "25+",
        "exclusive_designs": "500+",
        "happy_customers": "10K+",
        "pure_silk_promise": "100%"
      }
    },
    "footer": {
      "brand_description": "Celebrating India''s rich weaving heritage with pure mulberry silk, traditional techniques, and timeless craftsmanship.",
      "instagram_url": "https://instagram.com",
      "facebook_url": "https://facebook.com",
      "youtube_url": "https://youtube.com",
      "payment_badges": ["Razorpay UPI", "Cards", "Net Banking", "Cash on Delivery"]
    },
    "seo": {
      "meta_title": "SHARAN SILKS | Pure Silk Sarees – A Legacy Woven in Pure Silk",
      "meta_description": "Discover authentic handwoven Kanchipuram, Banarasi, Dharmavaram, Mysore, Gadwal, and Uppada pure silk sarees."
    },
    "policies": {
      "shipping_policy": "",
      "return_policy": "",
      "refund_policy": ""
    },
    "shipping_zones": {
      "serviceable_pincodes": "",
      "standard_eta_days": "3-5 business days",
      "express_eta_days": "1-2 business days",
      "cod_pincodes": ""
    }
  }'::jsonb,
  ADD COLUMN IF NOT EXISTS stylist_config JSONB NOT NULL DEFAULT '{
    "enabled": true,
    "occasions": ["Wedding","Bridal","Festive","Traditional","Gifting","Reception"],
    "budget_ranges": [
      {"value":"under_15000","label":"Under ₹15,000"},
      {"value":"15000_35000","label":"₹15,000 – ₹35,000"},
      {"value":"35000_75000","label":"₹35,000 – ₹75,000"},
      {"value":"above_75000","label":"₹75,000 & Above"},
      {"value":"any","label":"All Budgets"}
    ],
    "colors": ["Crimson Red","Deep Maroon","Royal Gold","Emerald Green","Peacock Blue","Ivory & Cream","Mustard & Haldi","Rose & Magenta"],
    "styles": ["Kanchipuram Pure Silk","Pure Silk Kanjivaram","Banarasi Pure Silk","Soft Silk Designer","Dharmavaram Pure Silk","Mysore Silk","Gadwal Silk","Uppada Silk"],
    "recipients": ["Myself","Bride / Trousseau","Mother","Sister / Relative","Special Gifting"],
    "eligible_product_ids": []
  }'::jsonb;

-- 8. Seed additional Saree Collections in categories (non-destructive)
INSERT INTO public.categories (name, slug, description, category_type, display_order, is_active, show_on_homepage)
VALUES
  ('Korvai Silk', 'korvai-silk', 'Traditional three-shuttle interlocked korvai temple border pure silk sarees.', 'collection', 1, TRUE, TRUE),
  ('Ganga Jamuna', 'ganga-jamuna', 'Dual-contrasting border pure silk sarees symbolizing sacred confluence.', 'collection', 2, TRUE, TRUE),
  ('Zari Weave', 'zari-weave', 'Richly brocaded pure zari sarees crafted for grand occasions.', 'collection', 3, TRUE, TRUE),
  ('Exclusive Designs', 'exclusive-designs', 'Limited-edition signature weaves curated by Sharan Silks.', 'collection', 4, TRUE, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- 9. Update get_public_store_settings() RPC to safely return cms_config & stylist_config (still excluding secrets/tokens)
DROP FUNCTION IF EXISTS public.get_public_store_settings();
CREATE FUNCTION public.get_public_store_settings()
RETURNS TABLE (
  store_name TEXT,
  tagline TEXT,
  logo_url TEXT,
  support_phone TEXT,
  support_whatsapp TEXT,
  support_email TEXT,
  announcement_items JSONB,
  cod_enabled BOOLEAN,
  cod_max_order_amount NUMERIC,
  free_shipping_threshold NUMERIC,
  standard_shipping_fee NUMERIC,
  express_shipping_fee NUMERIC,
  default_tax_rate NUMERIC,
  cms_config JSONB,
  stylist_config JSONB
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    s.store_name,
    s.tagline,
    s.logo_url,
    s.support_phone,
    s.support_whatsapp,
    s.support_email,
    s.announcement_items,
    s.cod_enabled,
    s.cod_max_order_amount,
    s.free_shipping_threshold,
    s.standard_shipping_fee,
    s.express_shipping_fee,
    s.default_tax_rate,
    s.cms_config,
    s.stylist_config
  FROM public.store_settings s
  WHERE s.singleton_key = 'default'
  LIMIT 1;
$$;
