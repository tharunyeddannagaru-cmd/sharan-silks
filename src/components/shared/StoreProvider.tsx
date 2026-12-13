"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface StoreContextValue {
  cartCount: number;
  wishlistProductIds: string[];
  isAuthenticated: boolean;
  refreshCounts: () => Promise<void>;
  addToCart: (productId: string, variantId?: string | null, quantity?: number, redirectToCheckout?: boolean) => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  showToast: (message: string, type?: "success" | "error") => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [cartCount, setCartCount] = useState(0);
  const [wishlistProductIds, setWishlistProductIds] = useState<string[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const refreshCounts = useCallback(async () => {
    try {
      const [cartRes, wlRes] = await Promise.all([fetch("/api/cart"), fetch("/api/wishlist")]);
      if (cartRes.ok) {
        setIsAuthenticated(true);
        const cartData = (await cartRes.json()) as { items?: Array<{ quantity: number }> };
        const totalQty = (cartData.items ?? []).reduce((sum, i) => sum + Number(i.quantity || 0), 0);
        setCartCount(totalQty);
      } else if (cartRes.status === 401) {
        setIsAuthenticated(false);
        setCartCount(0);
      }

      if (wlRes.ok) {
        const wlData = (await wlRes.json()) as { items?: Array<{ product_id: string }> };
        setWishlistProductIds((wlData.items ?? []).map((i) => i.product_id));
      } else if (wlRes.status === 401) {
        setWishlistProductIds([]);
      }
    } catch {
      // Ignore transient offline errors
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function initCounts() {
      try {
        const [cartRes, wlRes] = await Promise.all([fetch("/api/cart"), fetch("/api/wishlist")]);
        if (cancelled) return;
        if (cartRes.ok) {
          setIsAuthenticated(true);
          const cartData = (await cartRes.json()) as { items?: Array<{ quantity: number }> };
          const totalQty = (cartData.items ?? []).reduce((sum, i) => sum + Number(i.quantity || 0), 0);
          if (!cancelled) setCartCount(totalQty);
        } else if (cartRes.status === 401) {
          setIsAuthenticated(false);
          setCartCount(0);
        }
        if (wlRes.ok) {
          const wlData = (await wlRes.json()) as { items?: Array<{ product_id: string }> };
          if (!cancelled) setWishlistProductIds((wlData.items ?? []).map((i) => i.product_id));
        } else if (wlRes.status === 401) {
          setWishlistProductIds([]);
        }
      } catch {
        // Ignore transient offline errors
      }
    }
    void initCounts();
    return () => {
      cancelled = true;
    };
  }, []);

  const addToCart = useCallback(
    async (productId: string, variantId: string | null = null, quantity = 1, redirectToCheckout = false) => {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, variantId, quantity }),
      });

      if (res.status === 401) {
        showToast("Please sign in to save sarees to your bag.", "error");
        router.push(`/auth/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }

      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(json.error || "Could not add saree to bag.", "error");
        return;
      }

      await refreshCounts();
      if (redirectToCheckout) {
        router.push("/checkout");
      } else {
        showToast("Added to your Sharan Silks bag.");
      }
    },
    [refreshCounts, router, showToast]
  );

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });

      if (res.status === 401) {
        showToast("Please sign in to save favourites to your wishlist.", "error");
        router.push(`/auth/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }

      const json = (await res.json()) as { wishlisted?: boolean; error?: string };
      if (!res.ok) {
        showToast(json.error || "Failed to update wishlist.", "error");
        return;
      }

      await refreshCounts();
      showToast(json.wishlisted ? "Saved to your wishlist." : "Removed from wishlist.");
    },
    [refreshCounts, router, showToast]
  );

  return (
    <StoreContext.Provider
      value={{
        cartCount,
        wishlistProductIds,
        isAuthenticated,
        refreshCounts,
        addToCart,
        toggleWishlist,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 rounded-lg border px-4 py-3 text-sm font-medium shadow-xl transition-all ${
            toast.type === "error"
              ? "border-red-300 bg-[#210607] text-[#F8F2E9]"
              : "border-[#C69A50] bg-[#350B0D] text-[#E6C58B]"
          }`}
        >
          {toast.message}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
