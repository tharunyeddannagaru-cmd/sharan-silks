-- ============================================================================
-- SHARAN SILKS – ROW LEVEL SECURITY (RLS), PUBLIC CONFIG RPC & STORAGE
-- ============================================================================

-- Helper: Check if user has active admin-level role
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
      AND ur.role IN ('staff', 'manager', 'admin', 'super_admin')
  );
$$;

-- Safe public storefront settings RPC (never exposes WhatsApp IDs/tokens or admin fields)
CREATE OR REPLACE FUNCTION public.get_public_store_settings()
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
  default_tax_rate NUMERIC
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
    s.default_tax_rate
  FROM public.store_settings s
  WHERE s.singleton_key = 'default'
  LIMIT 1;
$$;

-- ----------------------------------------------------------------------------
-- Enable RLS on ALL 28 Tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homepage_banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- Profiles & Roles
-- ----------------------------------------------------------------------------
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "user_roles_select_own_or_admin" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "user_roles_admin_manage" ON public.user_roles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- Addresses
-- ----------------------------------------------------------------------------
CREATE POLICY "addresses_own_manage" ON public.addresses
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- ----------------------------------------------------------------------------
-- Catalog (Public read for active/published, Admin write)
-- ----------------------------------------------------------------------------
CREATE POLICY "categories_public_read" ON public.categories
  FOR SELECT USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "categories_admin_write" ON public.categories
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "products_public_read" ON public.products
  FOR SELECT USING (is_published = TRUE OR public.is_admin());

CREATE POLICY "products_admin_write" ON public.products
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "product_images_public_read" ON public.product_images
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND (p.is_published = TRUE OR public.is_admin()))
  );

CREATE POLICY "product_images_admin_write" ON public.product_images
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "product_categories_public_read" ON public.product_categories
  FOR SELECT USING (TRUE);

CREATE POLICY "product_categories_admin_write" ON public.product_categories
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "product_variants_public_read" ON public.product_variants
  FOR SELECT USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "product_variants_admin_write" ON public.product_variants
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "inventory_public_read" ON public.inventory
  FOR SELECT USING (TRUE);

CREATE POLICY "inventory_admin_write" ON public.inventory
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "inventory_movements_admin_only" ON public.inventory_movements
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- Carts & Wishlists
-- ----------------------------------------------------------------------------
CREATE POLICY "carts_own_manage" ON public.carts
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "cart_items_own_manage" ON public.cart_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND (c.user_id = auth.uid() OR public.is_admin()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND (c.user_id = auth.uid() OR public.is_admin()))
  );

CREATE POLICY "wishlists_own_manage" ON public.wishlists
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "wishlist_items_own_manage" ON public.wishlist_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.wishlists w WHERE w.id = wishlist_id AND (w.user_id = auth.uid() OR public.is_admin()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.wishlists w WHERE w.id = wishlist_id AND (w.user_id = auth.uid() OR public.is_admin()))
  );

-- ----------------------------------------------------------------------------
-- Coupons & Coupon Usage
-- ----------------------------------------------------------------------------
CREATE POLICY "coupons_public_active_read" ON public.coupons
  FOR SELECT USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "coupons_admin_write" ON public.coupons
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "coupon_usage_own_or_admin" ON public.coupon_usage
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "coupon_usage_admin_write" ON public.coupon_usage
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- Orders, Items, Payments, Refunds, Shipments, Invoices
-- ----------------------------------------------------------------------------
CREATE POLICY "orders_own_read_or_admin" ON public.orders
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "orders_admin_manage" ON public.orders
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "order_items_own_read_or_admin" ON public.order_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin()))
  );

CREATE POLICY "order_items_admin_manage" ON public.order_items
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "payments_own_read_or_admin" ON public.payments
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "payments_admin_manage" ON public.payments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "refunds_own_read_or_admin" ON public.refunds
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin()))
  );

CREATE POLICY "refunds_admin_manage" ON public.refunds
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "shipments_own_read_or_admin" ON public.shipments
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin()))
  );

CREATE POLICY "shipments_admin_manage" ON public.shipments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "invoices_own_read_or_admin" ON public.invoices
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "invoices_admin_manage" ON public.invoices
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- Reviews (Verified purchase enforced)
-- ----------------------------------------------------------------------------
CREATE POLICY "reviews_public_approved_read" ON public.reviews
  FOR SELECT USING (status = 'approved' OR auth.uid() = user_id OR public.is_admin());

CREATE POLICY "reviews_verified_customer_insert" ON public.reviews
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
      FROM public.orders o
      JOIN public.order_items oi ON oi.order_id = o.id
      WHERE o.user_id = auth.uid()
        AND o.order_status = 'delivered'
        AND oi.product_id = reviews.product_id
    )
  );

CREATE POLICY "reviews_admin_manage" ON public.reviews
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- Newsletter, Banners, Notifications, Store Settings, Admin Logs
-- ----------------------------------------------------------------------------
CREATE POLICY "newsletter_public_insert" ON public.newsletter_subscribers
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "newsletter_admin_manage" ON public.newsletter_subscribers
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "homepage_banners_public_read" ON public.homepage_banners
  FOR SELECT USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "homepage_banners_admin_write" ON public.homepage_banners
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "notifications_own_or_admin_read" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "notifications_admin_manage" ON public.notifications
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "store_settings_admin_only" ON public.store_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "admin_activity_logs_admin_only" ON public.admin_activity_logs
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- Supabase Storage Buckets
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('product-images', 'product-images', TRUE),
  ('banners', 'banners', TRUE),
  ('invoices', 'invoices', FALSE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "storage_public_read_products_banners" ON storage.objects
  FOR SELECT USING (bucket_id IN ('product-images', 'banners'));

CREATE POLICY "storage_admin_manage_all" ON storage.objects
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
