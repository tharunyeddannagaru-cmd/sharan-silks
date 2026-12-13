import React from "react";
import { Header } from "@/components/storefront/Header";
import { Footer } from "@/components/storefront/Footer";
import { getActiveCategories, getPublicStoreSettings } from "@/lib/store/queries";

export async function StorefrontShell({ children }: { children: React.ReactNode }) {
  const [settings, categories] = await Promise.all([
    getPublicStoreSettings(),
    getActiveCategories(),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F2E9] text-[#2B1916]">
      <Header settings={settings} categories={categories} />
      <main className="flex-1 overflow-x-clip">{children}</main>
      <Footer settings={settings} />
    </div>
  );
}
