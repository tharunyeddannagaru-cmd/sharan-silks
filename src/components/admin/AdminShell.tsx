"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  BarChart3,
  Boxes,
  CalendarHeart,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FolderTree,
  Landmark,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  MessageSquareQuote,
  Monitor,
  Package,
  RotateCcw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Truck,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SharanLogoMark } from "@/components/shared/SharanLogoMark";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/analytics", label: "Sales Analytics", icon: BarChart3 },
  { href: "/admin/products", label: "Product Management", icon: ShoppingBag },
  { href: "/admin/collections", label: "Saree Collections", icon: Layers },
  { href: "/admin/occasions", label: "Occasion Management", icon: CalendarHeart },
  { href: "/admin/categories", label: "Category Management", icon: FolderTree },
  { href: "/admin/orders", label: "Orders Management", icon: Package },
  { href: "/admin/customers", label: "Customer Management", icon: Users },
  { href: "/admin/inventory", label: "Inventory Management", icon: Boxes },
  { href: "/admin/payments", label: "Razorpay Payments", icon: CreditCard },
  { href: "/admin/refunds", label: "Refund Management", icon: RotateCcw },
  { href: "/admin/coupons", label: "Coupons & Offers", icon: Tag },
  { href: "/admin/homepage", label: "Homepage Management", icon: Monitor },
  { href: "/admin/ai-stylist", label: "AI Silk Stylist", icon: Sparkles },
  { href: "/admin/legacy", label: "Our Legacy Management", icon: Landmark },
  { href: "/admin/reviews", label: "Customer Reviews", icon: MessageSquareQuote },
  { href: "/admin/newsletter", label: "Newsletter Subscribers", icon: Mail },
  { href: "/admin/notifications?channel=whatsapp", label: "WhatsApp Notifications", icon: MessageCircle },
  { href: "/admin/notifications?channel=email", label: "Email Notifications", icon: Mail },
  { href: "/admin/invoices", label: "Invoice Management", icon: FileText },
  { href: "/admin/reports", label: "Sales Reports", icon: FileSpreadsheet },
  { href: "/admin/shipping", label: "Shipping Management", icon: Truck },
  { href: "/admin/settings", label: "Store Settings", icon: Settings },
  { href: "/admin/users", label: "Admin Users & Roles", icon: ShieldCheck },
  { href: "/admin/logs", label: "Activity Logs", icon: Activity },
];

function AdminNavLinks({
  collapsed,
  onNavigate,
  onSignOut,
}: {
  collapsed: boolean;
  onNavigate: () => void;
  onSignOut: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function isItemActive(href: string) {
    if (href === "/admin") return pathname === "/admin";
    if (href.includes("?channel=")) {
      const [base, query] = href.split("?");
      const targetChannel = new URLSearchParams(query).get("channel");
      const currentChannel = searchParams.get("channel") || "whatsapp";
      return pathname === base && currentChannel === targetChannel;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isItemActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            title={item.label}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-all ${
              active
                ? "border-l-2 border-[#E6C58B] bg-[#350B0D] text-[#E6C58B] shadow-sm"
                : "text-[#F8F2E9]/80 hover:bg-[#350B0D]/60 hover:text-[#E6C58B]"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0 text-[#C69A50]" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}

      <button
        type="button"
        title="Logout"
        onClick={onSignOut}
        className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-[#E6C58B]/90 transition hover:bg-[#350B0D]"
      >
        <LogOut className="h-4 w-4 shrink-0 text-[#C69A50]" />
        {!collapsed && <span>Logout</span>}
      </button>
    </nav>
  );
}

export function AdminShell({
  children,
  adminEmail,
  roles,
}: {
  children: React.ReactNode;
  adminEmail: string;
  roles: string[];
}) {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  }

  const sidebarContent = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#210607] via-[#2B080A] to-[#1A0405] text-[#F8F2E9]">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-[#C69A50]/30 px-4 py-4">
        {!isCollapsed && (
          <div className="flex items-center gap-2.5">
            <SharanLogoMark className="h-9 w-9 shrink-0" />
            <div>
              <span className="block font-heritage text-lg font-bold tracking-[0.12em] text-[#E6C58B]">
                SHARAN SILKS
              </span>
              <p className="text-[9px] uppercase tracking-[0.22em] text-[#C69A50]">
                Pure Silk Admin
              </p>
            </div>
          </div>
        )}
        {isCollapsed && <SharanLogoMark className="mx-auto h-8 w-8" />}
        <button
          type="button"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={() => setCollapsed((c) => !c)}
          className="hidden rounded border border-[#C69A50]/30 p-1 text-[#E6C58B] hover:bg-[#350B0D] lg:inline-flex"
        >
          {isCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* 25 Nav Links + 26th Logout */}
      <Suspense fallback={<div className="flex-1" />}>
        <AdminNavLinks
          collapsed={isCollapsed}
          onNavigate={() => setSidebarOpen(false)}
          onSignOut={() => void handleSignOut()}
        />
      </Suspense>

      {/* Admin Identity Footer */}
      {!isCollapsed && (
        <div className="border-t border-[#C69A50]/25 p-3.5 text-xs">
          <p className="truncate font-semibold text-[#E6C58B]">{adminEmail}</p>
          <p className="mt-0.5 truncate text-[10px] uppercase tracking-wider text-[#F8F2E9]/60">
            {roles.join(", ")}
          </p>
          <Link
            href="/"
            className="mt-2.5 flex items-center justify-center gap-1.5 rounded-lg border border-[#C69A50]/40 py-1.5 text-[11px] text-[#E6C58B] hover:bg-[#350B0D]"
          >
            <ExternalLink className="h-3 w-3" />
            <span>View Live Storefront</span>
          </Link>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F2E9] text-[#2B1916]">
      <aside
        className={`hidden shrink-0 border-r border-[#C69A50]/30 transition-all duration-200 lg:block ${
          collapsed ? "w-16" : "w-64"
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent(collapsed)}</div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 h-full w-68">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 z-20 text-[#E6C58B]"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent(false)}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C69A50]/30 bg-white px-4 py-3 shadow-xs lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              aria-label="Open admin menu"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-[#C69A50]/40 p-1.5 text-[#350B0D] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <span className="block truncate font-heritage text-base font-bold text-[#350B0D] sm:text-xl">
                SHARAN SILKS – Administration
              </span>
              <p className="hidden text-[11px] text-[#6B5650] sm:block">
                Luxury Silk Heritage Store Operations & Real-Time Database Control
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/admin/products"
              className="hidden rounded-lg border border-[#C69A50] px-3 py-1.5 text-xs font-semibold text-[#350B0D] hover:bg-[#F4EADF] sm:inline-block"
            >
              + Add Saree
            </Link>
            <Link
              href="/admin/orders"
              className="rounded-lg bg-[#350B0D] px-3.5 py-1.5 text-xs font-semibold text-[#E6C58B] hover:bg-[#210607]"
            >
              Orders
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
