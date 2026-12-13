import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  Category,
  HomepageBanner,
  Product,
  PublicStoreSettings,
  Review,
} from "@/lib/types/database";

export const DEFAULT_PUBLIC_SETTINGS: PublicStoreSettings = {
  store_name: "SHARAN SILKS",
  tagline: "PURE SILK SAREES",
  logo_url: null,
  support_phone: "+91 72072 59627",
  support_whatsapp: "+91 72072 59627",
  support_email: "care@sharansilks.com",
  announcement_items: [
    "Free Shipping Across India",
    "100% Pure Handwoven Silk",
    "Silk Mark Certified Heritage",
    "WhatsApp Bridal Concierge",
  ],
  cod_enabled: true,
  cod_max_order_amount: 50000,
  free_shipping_threshold: 5000,
  standard_shipping_fee: 150,
  express_shipping_fee: 350,
  default_tax_rate: 5,
};

export async function getPublicStoreSettings(): Promise<PublicStoreSettings> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return DEFAULT_PUBLIC_SETTINGS;

  const { data, error } = await supabase.rpc("get_public_store_settings");
  if (error || !data || !Array.isArray(data) || data.length === 0) {
    return DEFAULT_PUBLIC_SETTINGS;
  }

  const row = data[0] as Partial<PublicStoreSettings>;
  return {
    ...DEFAULT_PUBLIC_SETTINGS,
    ...row,
    announcement_items: Array.isArray(row.announcement_items)
      ? row.announcement_items
      : DEFAULT_PUBLIC_SETTINGS.announcement_items,
  };
}

export async function getActiveCategories(type?: "silk_type" | "occasion" | "collection"): Promise<Category[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  let query = supabase
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("display_order", { ascending: true });

  if (type) {
    query = query.eq("category_type", type);
  }

  const { data } = await query;
  return (data ?? []) as Category[];
}

export async function getHomepageBanners(): Promise<HomepageBanner[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("homepage_banners")
    .select("*")
    .eq("is_active", true)
    .order("display_order", { ascending: true });

  return (data ?? []) as HomepageBanner[];
}

export interface ProductFilterParams {
  search?: string;
  silkType?: string;
  occasion?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  featuredOnly?: boolean;
  newArrivalsOnly?: boolean;
  sort?: "newest" | "price_asc" | "price_desc" | "rating" | "featured";
  limit?: number;
}

export async function getPublishedProducts(filters: ProductFilterParams = {}): Promise<Product[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  let query = supabase
    .from("products")
    .select(
      `
      *,
      product_images (id, product_id, image_url, storage_path, alt_text, display_order, is_primary),
      product_variants (id, product_id, sku, variant_name, color_name, color_hex, blouse_option, price_override, stock_quantity, is_active),
      inventory (id, product_id, stock_quantity, reserved_quantity, low_stock_threshold, warehouse_location, updated_at)
    `
    )
    .eq("is_published", true);

  if (filters.silkType) {
    query = query.ilike("silk_type", `%${filters.silkType}%`);
  }
  if (filters.occasion) {
    query = query.contains("occasion_tags", [filters.occasion.toLowerCase()]);
  }
  if (filters.color) {
    query = query.or(`primary_color.ilike.%${filters.color}%,color_family.ilike.%${filters.color}%`);
  }
  if (filters.featuredOnly) {
    query = query.eq("is_featured", true);
  }
  if (filters.newArrivalsOnly) {
    query = query.eq("is_new_arrival", true);
  }
  if (filters.search) {
    const q = filters.search.trim();
    if (q) {
      query = query.or(
        `name.ilike.%${q}%,silk_type.ilike.%${q}%,short_description.ilike.%${q}%,primary_color.ilike.%${q}%,sku.ilike.%${q}%`
      );
    }
  }

  switch (filters.sort) {
    case "price_asc":
      query = query.order("discounted_price", { ascending: true, nullsFirst: false });
      break;
    case "price_desc":
      query = query.order("original_price", { ascending: false });
      break;
    case "rating":
      query = query.order("rating_avg", { ascending: false });
      break;
    case "featured":
      query = query.order("is_featured", { ascending: false }).order("created_at", { ascending: false });
      break;
    default:
      query = query.order("created_at", { ascending: false });
  }

  if (filters.limit) {
    query = query.limit(filters.limit);
  }

  const { data } = await query;
  let products = (data ?? []) as Product[];

  if (filters.minPrice !== undefined) {
    products = products.filter(
      (p) => (p.discounted_price ?? p.original_price) >= (filters.minPrice ?? 0)
    );
  }
  if (filters.maxPrice !== undefined) {
    products = products.filter(
      (p) => (p.discounted_price ?? p.original_price) <= (filters.maxPrice ?? Number.MAX_SAFE_INTEGER)
    );
  }

  return products;
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("products")
    .select(
      `
      *,
      product_images (id, product_id, image_url, storage_path, alt_text, display_order, is_primary),
      product_variants (id, product_id, sku, variant_name, color_name, color_hex, blouse_option, price_override, stock_quantity, is_active),
      inventory (id, product_id, stock_quantity, reserved_quantity, low_stock_threshold, warehouse_location, updated_at)
    `
    )
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  return (data as Product | null) ?? null;
}

export async function getApprovedVerifiedReviews(limit = 6, productId?: string): Promise<Review[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  let query = supabase
    .from("reviews")
    .select(
      `
      id, product_id, user_id, order_id, rating, title, comment, is_verified_purchase, status, created_at,
      profiles (full_name, avatar_url),
      products (name, slug)
    `
    )
    .eq("status", "approved")
    .eq("is_verified_purchase", true)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (productId) {
    query = query.eq("product_id", productId);
  }

  const { data } = await query;
  return (data ?? []) as unknown as Review[];
}
