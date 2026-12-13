-- ============================================================================
-- SHARAN SILKS – ATOMIC CHECKOUT / INVENTORY RPCs & DEFAULT TAXONOMY
-- ============================================================================

-- Atomic inventory adjustment (creates audit record in inventory_movements)
CREATE OR REPLACE FUNCTION public.adjust_inventory_stock(
  p_product_id UUID,
  p_delta INTEGER,
  p_movement_type TEXT,
  p_reference_type TEXT DEFAULT NULL,
  p_reference_id UUID DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_actor_id UUID DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prev INTEGER;
  v_next INTEGER;
BEGIN
  INSERT INTO public.inventory (product_id, stock_quantity)
  VALUES (p_product_id, 0)
  ON CONFLICT (product_id) DO NOTHING;

  SELECT stock_quantity INTO v_prev
  FROM public.inventory
  WHERE product_id = p_product_id
  FOR UPDATE;

  v_next := v_prev + p_delta;
  IF v_next < 0 THEN
    RAISE EXCEPTION 'Insufficient stock for product % (available: %, requested change: %)', p_product_id, v_prev, p_delta;
  END IF;

  UPDATE public.inventory
  SET stock_quantity = v_next,
      updated_at = NOW()
  WHERE product_id = p_product_id;

  INSERT INTO public.inventory_movements (
    product_id,
    movement_type,
    quantity_change,
    previous_quantity,
    new_quantity,
    reference_type,
    reference_id,
    notes,
    created_by
  )
  VALUES (
    p_product_id,
    p_movement_type,
    p_delta,
    v_prev,
    v_next,
    p_reference_type,
    p_reference_id,
    p_notes,
    p_actor_id
  );

  RETURN v_next;
END;
$$;

-- Seed core silk & occasion categories (structural taxonomy; no mock products)
INSERT INTO public.categories (name, slug, description, category_type, display_order, is_active, show_on_homepage)
VALUES
  ('Kanchipuram Pure Silk', 'kanchipuram-pure-silk', 'Handwoven temple borders in pure mulberry silk and real zari from Kanchipuram.', 'silk_type', 1, TRUE, TRUE),
  ('Pure Silk Kanjivaram', 'pure-silk-kanjivaram', 'Heirloom bridal and festive Kanjivaram weaves crafted on traditional korvai looms.', 'silk_type', 2, TRUE, TRUE),
  ('Banarasi Pure Silk', 'banarasi-pure-silk', 'Opulent Katan silk sarees with intricate kadhua, jangla, and shikargah zari motifs.', 'silk_type', 3, TRUE, TRUE),
  ('Soft Silk Designer', 'soft-silk-designer', 'Fluid, lightweight pure silk sarees with contemporary borders and effortless drape.', 'silk_type', 4, TRUE, TRUE),
  ('Dharmavaram Pure Silk', 'dharmavaram-pure-silk', 'Rich, muted-tone pure silk sarees distinguished by broad ornate pallus.', 'silk_type', 5, TRUE, TRUE),
  ('Mysore Silk', 'mysore-silk', 'Lustrous crepe-de-chine pure silk with minimalist pure gold zari stripes.', 'silk_type', 6, TRUE, TRUE),
  ('Gadwal Silk', 'gadwal-silk', 'Featherlight handloom weaves combining crisp silk bodies with contrasting kuttu borders.', 'silk_type', 7, TRUE, TRUE),
  ('Uppada Silk', 'uppada-silk', 'Delicate Jamdani-inspired pure silk sarees woven with timeless geometric and floral artistry.', 'silk_type', 8, TRUE, TRUE),
  ('Wedding', 'wedding', 'Auspicious bridal trousseaus and muhurtham pure silk sarees.', 'occasion', 1, TRUE, TRUE),
  ('Bridal', 'bridal', 'Regal handcrafted Kanjivaram and Banarasi bridal masterpieces.', 'occasion', 2, TRUE, TRUE),
  ('Festive', 'festive', 'Luminous jewel-toned silks for Diwali, Pongal, Navratri, and family celebrations.', 'occasion', 3, TRUE, TRUE),
  ('Traditional', 'traditional', 'Classic temple motifs, checks, and heirloom weaves for timeless rituals.', 'occasion', 4, TRUE, TRUE),
  ('Gifting', 'gifting', 'Curated pure silk keepsakes for auspicious milestones and cherished occasions.', 'occasion', 5, TRUE, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- Seed default homepage hero & looms CMS entries (editable via /admin/homepage)
INSERT INTO public.homepage_banners (section, title, subtitle, badge_text, cta_label, cta_href, secondary_cta_label, secondary_cta_href, display_order, is_active)
SELECT
  'hero',
  'A LEGACY WOVEN IN PURE SILK',
  'From our looms to your traditions. Handcrafted Kanchipuram, Banarasi, and heritage mulberry silk sarees woven by master artisans.',
  'HERITAGE WEAVES SINCE GENERATIONS',
  'Explore Pure Silks',
  '/collections',
  'Find My Saree',
  '/ai-stylist',
  1,
  TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.homepage_banners WHERE section = 'hero'
);

INSERT INTO public.homepage_banners (section, title, subtitle, badge_text, cta_label, cta_href, secondary_cta_label, secondary_cta_href, display_order, is_active)
SELECT
  'hero',
  'THE ROYAL BRIDAL MUHURTHAM EDIT',
  'Pure korvai Kanjivarams and heirloom Banarasi katan weaves adorned with antique zari craftsmanship.',
  'BRIDAL TROUSSEAU COLLECTION',
  'Shop Bridal Silks',
  '/collections?occasion=bridal',
  'Consult AI Stylist',
  '/ai-stylist',
  2,
  TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM public.homepage_banners WHERE section = 'hero' AND display_order = 2
);
