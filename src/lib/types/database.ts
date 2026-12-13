export type UserRole =
  | "customer"
  | "staff"
  | "customer_support"
  | "inventory_manager"
  | "order_manager"
  | "product_manager"
  | "manager"
  | "admin"
  | "super_admin";

export type OrderStatus =
  | "pending"
  | "payment_pending"
  | "confirmed"
  | "processing"
  | "quality_check"
  | "packed"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "returned"
  | "refunded";

export type PaymentMethod = "razorpay" | "cod";

export type PaymentStatus =
  | "pending"
  | "paid"
  | "failed"
  | "refunded"
  | "partially_refunded"
  | "cod_pending";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  email_verified: boolean;
  marketing_opt_in: boolean;
  created_at: string;
  updated_at: string;
}

export interface Address {
  id: string;
  user_id: string;
  label: string;
  recipient_name: string;
  phone: string;
  address_line1: string;
  address_line2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default_shipping: boolean;
  is_default_billing: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  category_type: "silk_type" | "occasion" | "collection";
  image_url: string | null;
  parent_id: string | null;
  display_order: number;
  is_active: boolean;
  show_on_homepage: boolean;
  seo_title?: string | null;
  seo_description?: string | null;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  storage_path: string | null;
  alt_text: string | null;
  display_order: number;
  is_primary: boolean;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  sku: string;
  variant_name: string;
  color_name: string | null;
  color_hex: string | null;
  blouse_option: string | null;
  price_override: number | null;
  stock_quantity: number;
  is_active: boolean;
}

export interface InventoryRecord {
  id: string;
  product_id: string;
  stock_quantity: number;
  reserved_quantity: number;
  low_stock_threshold: number;
  warehouse_location: string | null;
  updated_at: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  silk_type: string;
  weave_origin: string | null;
  occasion_tags: string[];
  primary_color: string | null;
  color_family: string | null;
  zari_type: string | null;
  fabric_purity: string | null;
  blouse_piece_included: boolean;
  saree_length_meters: number | null;
  weight_grams: number | null;
  care_instructions: string | null;
  original_price: number;
  discounted_price: number | null;
  gst_rate: number;
  rating_avg: number;
  review_count: number;
  is_featured: boolean;
  is_new_arrival: boolean;
  is_best_seller?: boolean;
  is_published: boolean;
  weaving_technique?: string | null;
  border_design?: string | null;
  blouse_details?: string | null;
  collection_name?: string | null;
  dimensions_text?: string | null;
  created_at: string;
  updated_at: string;
  product_images?: ProductImage[];
  product_variants?: ProductVariant[];
  inventory?: InventoryRecord | InventoryRecord[] | null;
  categories?: Category[];
}

export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  usage_limit: number | null;
  used_count: number;
  per_user_limit: number;
  starts_at: string;
  expires_at: string | null;
  is_active: boolean;
  offer_tag?: string | null;
  customer_eligibility?: string | null;
  applicable_product_ids?: string[];
  applicable_category_ids?: string[];
}

export interface HomepageBanner {
  id: string;
  section: "hero" | "promotional" | "announcement" | "occasion_highlight" | "looms";
  title: string;
  subtitle: string | null;
  badge_text: string | null;
  cta_label: string | null;
  cta_href: string | null;
  secondary_cta_label: string | null;
  secondary_cta_href: string | null;
  image_url: string | null;
  video_url: string | null;
  display_order: number;
  is_active: boolean;
}

export interface Review {
  id: string;
  product_id: string;
  user_id: string;
  order_id: string | null;
  rating: number;
  title: string | null;
  comment: string;
  is_verified_purchase: boolean;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  profiles?: { full_name: string | null; avatar_url: string | null } | null;
  products?: { name: string; slug: string } | null;
}

export interface PublicStoreSettings {
  store_name: string;
  tagline: string;
  logo_url: string | null;
  support_phone: string | null;
  support_whatsapp: string | null;
  support_email: string | null;
  announcement_items: string[];
  cod_enabled: boolean;
  cod_max_order_amount: number | null;
  free_shipping_threshold: number;
  standard_shipping_fee: number;
  express_shipping_fee: number;
  default_tax_rate: number;
  cms_config?: Record<string, unknown>;
  stylist_config?: Record<string, unknown>;
}

export interface StoreSettings extends PublicStoreSettings {
  id: string;
  business_legal_name: string | null;
  business_address: string | null;
  business_city: string | null;
  business_state: string | null;
  business_postal_code: string | null;
  gstin: string | null;
  razorpay_mode: "test" | "live";
  whatsapp_enabled: boolean;
  whatsapp_phone_number_id: string | null;
  whatsapp_business_account_id: string | null;
  whatsapp_seller_phone: string | null;
  whatsapp_templates: Record<string, string>;
  whatsapp_preferences: Record<string, boolean>;
  email_notifications_enabled: boolean;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name: string;
  product_sku: string;
  variant_name: string | null;
  image_url: string | null;
  unit_price: number;
  quantity: number;
  tax_rate: number;
  tax_amount: number;
  line_total: number;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: Record<string, string>;
  billing_address: Record<string, string>;
  delivery_option: "standard" | "express" | "boutique_pickup";
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  coupon_code: string | null;
  subtotal: number;
  discount_amount: number;
  shipping_amount: number;
  tax_amount: number;
  total_amount: number;
  notes: string | null;
  placed_at: string;
  order_items?: OrderItem[];
  shipments?: {
    courier_name: string | null;
    tracking_number: string | null;
    tracking_url: string | null;
    shipment_status: string;
    estimated_delivery: string | null;
  } | null;
  invoices?: {
    id: string;
    invoice_number: string;
    invoice_date: string;
    status: string;
  } | null;
}

export function getEffectivePrice(product: Pick<Product, "original_price" | "discounted_price">): number {
  if (product.discounted_price !== null && product.discounted_price < product.original_price) {
    return Number(product.discounted_price);
  }
  return Number(product.original_price);
}

export function getProductStock(product: Pick<Product, "inventory">): number {
  if (!product.inventory) return 0;
  const inv = Array.isArray(product.inventory) ? product.inventory[0] : product.inventory;
  if (!inv) return 0;
  return Math.max(0, Number(inv.stock_quantity) - Number(inv.reserved_quantity ?? 0));
}

export function getPrimaryImage(product: Pick<Product, "product_images">): string | null {
  const imgs = product.product_images ?? [];
  if (imgs.length === 0) return null;
  const primary = imgs.find((i) => i.is_primary) ?? [...imgs].sort((a, b) => a.display_order - b.display_order)[0];
  return primary?.image_url ?? null;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
