"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, User } from "lucide-react";
import { SharanLogoMark } from "@/components/shared/SharanLogoMark";
import { createClient } from "@/lib/supabase/client";
import { useStore } from "@/components/shared/StoreProvider";

const ADMIN_ROLE_SET = new Set([
  "staff",
  "customer_support",
  "inventory_manager",
  "order_manager",
  "product_manager",
  "manager",
  "admin",
  "super_admin",
]);

export default function LoginPage() {
  const router = useRouter();
  const { refreshCounts } = useStore();
  const [loginMode, setLoginMode] = useState<"customer" | "admin">("customer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data, error: authErr } = await supabase.auth.signInWithPassword({ email, password });
      if (authErr || !data.user) {
        setError(authErr?.message || "Invalid credentials.");
        setLoading(false);
        return;
      }

      if (loginMode === "admin") {
        const { data: roleRows } = await supabase
          .from("user_roles")
          .select("role, is_active")
          .eq("user_id", data.user.id)
          .eq("is_active", true);

        const isAdmin = (roleRows ?? []).some((r) => ADMIN_ROLE_SET.has(String(r.role)));
        if (!isAdmin) {
          await supabase.auth.signOut();
          setError(
            "Access denied. This account does not have an active Admin role in user_roles."
          );
          setLoading(false);
          return;
        }

        await refreshCounts();
        router.push("/admin");
        router.refresh();
        return;
      }

      await refreshCounts();
      const next = new URLSearchParams(window.location.search).get("next") || "/account";
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#210607] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#C69A50]/50 bg-[#F8F2E9] p-8 shadow-2xl">
        <div className="text-center">
          <SharanLogoMark className="mx-auto h-14 w-14" />
          <Link href="/" className="mt-2 block font-heritage text-2xl font-bold tracking-widest text-[#350B0D]">
            SHARAN SILKS
          </Link>
          <h1 className="mt-2 font-heritage text-3xl font-bold text-[#350B0D]">
            {loginMode === "admin" ? "Admin Portal Sign In" : "Patron Sign In"}
          </h1>
          <p className="mt-1 text-xs text-[#6B5650]">
            {loginMode === "admin"
              ? "Role-protected access to Sharan Silks store operations"
              : "Access your bag, wishlist, orders, and invoices"}
          </p>
        </div>

        {/* Customer / Admin Mode Switcher */}
        <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl border border-[#C69A50]/40 bg-[#F4EADF] p-1">
          <button
            type="button"
            onClick={() => {
              setLoginMode("customer");
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold uppercase tracking-wider transition ${
              loginMode === "customer"
                ? "bg-[#350B0D] text-[#E6C58B] shadow-sm"
                : "text-[#350B0D] hover:bg-white/60"
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>Customer</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setLoginMode("admin");
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold uppercase tracking-wider transition ${
              loginMode === "admin"
                ? "bg-[#350B0D] text-[#E6C58B] shadow-sm"
                : "text-[#350B0D] hover:bg-white/60"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Admin</span>
          </button>
        </div>

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#350B0D]">
              {loginMode === "admin" ? "Admin Email" : "Email Address"}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/45 bg-white px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#350B0D]">
                Password
              </label>
              <Link href="/auth/forgot-password" className="text-xs text-[#C69A50] hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/45 bg-white px-3.5 py-2.5 text-sm"
            />
          </div>

          {error && <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#350B0D] py-3 text-xs font-bold uppercase tracking-wider text-[#E6C58B] hover:bg-[#210607] disabled:opacity-60"
          >
            {loading
              ? loginMode === "admin"
                ? "Verifying Admin Access..."
                : "Signing In..."
              : loginMode === "admin"
                ? "Sign In to Admin Dashboard"
                : "Sign In"}
          </button>
        </form>

        {loginMode === "customer" ? (
          <p className="mt-6 text-center text-xs text-[#6B5650]">
            New to Sharan Silks?{" "}
            <Link href="/auth/register" className="font-bold text-[#350B0D] hover:underline">
              Create an Account
            </Link>
          </p>
        ) : (
          <p className="mt-6 text-center text-xs text-[#6B5650]">
            Protected portal · Authorized Sharan Silks administrators only
          </p>
        )}
      </div>
    </div>
  );
}
