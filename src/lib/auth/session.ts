import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/types/database";

export const ADMIN_ROLES: UserRole[] = [
  "staff",
  "customer_support",
  "inventory_manager",
  "order_manager",
  "product_manager",
  "manager",
  "admin",
  "super_admin",
];

export type AdminModule =
  | "dashboard"
  | "analytics"
  | "products"
  | "collections"
  | "occasions"
  | "categories"
  | "orders"
  | "customers"
  | "inventory"
  | "payments"
  | "refunds"
  | "coupons"
  | "homepage"
  | "ai_stylist"
  | "legacy"
  | "reviews"
  | "newsletter"
  | "notifications"
  | "invoices"
  | "reports"
  | "shipping"
  | "settings"
  | "users"
  | "logs";

const ROLE_MODULES: Record<UserRole, AdminModule[] | "*"> = {
  super_admin: "*",
  admin: "*",
  manager: "*",
  staff: ["dashboard", "orders", "customers", "invoices", "reviews"],
  product_manager: [
    "dashboard",
    "products",
    "collections",
    "occasions",
    "categories",
    "homepage",
    "ai_stylist",
    "legacy",
  ],
  order_manager: [
    "dashboard",
    "orders",
    "shipping",
    "invoices",
    "payments",
    "refunds",
    "customers",
    "notifications",
  ],
  inventory_manager: ["dashboard", "inventory", "products", "reports"],
  customer_support: ["dashboard", "orders", "customers", "reviews", "invoices", "notifications"],
  customer: [],
};

export function hasModuleAccess(roles: UserRole[], module: AdminModule): boolean {
  return roles.some((role) => {
    const allowed = ROLE_MODULES[role];
    if (!allowed) return false;
    return allowed === "*" || allowed.includes(module);
  });
}

export interface SessionContext {
  userId: string;
  email: string;
  roles: UserRole[];
  isAdmin: boolean;
}

export async function getSessionContext(): Promise<SessionContext | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: roleRows } = await supabase
    .from("user_roles")
    .select("role, is_active")
    .eq("user_id", user.id)
    .eq("is_active", true);

  const roles = (roleRows ?? []).map((r) => r.role as UserRole);
  const isAdmin = roles.some((role) => ADMIN_ROLES.includes(role));

  return {
    userId: user.id,
    email: user.email ?? "",
    roles,
    isAdmin,
  };
}

export async function requireCustomerSession(): Promise<SessionContext> {
  const session = await getSessionContext();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}

export async function requireAdminSession(requiredModule?: AdminModule): Promise<SessionContext> {
  const session = await getSessionContext();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  if (!session.isAdmin) {
    throw new Error("FORBIDDEN");
  }
  if (requiredModule && !hasModuleAccess(session.roles, requiredModule)) {
    throw new Error("FORBIDDEN");
  }
  return session;
}
