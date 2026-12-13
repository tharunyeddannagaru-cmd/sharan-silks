"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SharanLogoMark } from "@/components/shared/SharanLogoMark";
import { createClient } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const router = useRouter();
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

      const { data: roleRows } = await supabase
        .from("user_roles")
        .select("role, is_active")
        .eq("user_id", data.user.id)
        .eq("is_active", true);

      const allowed = (roleRows ?? []).some((r) =>
        [
          "staff",
          "customer_support",
          "inventory_manager",
          "order_manager",
          "product_manager",
          "manager",
          "admin",
          "super_admin",
        ].includes(String(r.role))
      );

      if (!allowed) {
        await supabase.auth.signOut();
        setError("Access denied. This portal is restricted to authorized Sharan Silks administrators.");
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#210607] px-4">
      <div className="w-full max-w-md rounded-2xl border-2 border-[#C69A50]/50 bg-[#F8F2E9] p-8 shadow-2xl">
        <div className="text-center">
          <SharanLogoMark className="mx-auto h-14 w-14" />
          <p className="mt-3 font-heritage text-2xl font-bold tracking-widest text-[#350B0D]">
            SHARAN SILKS
          </p>
          <h1 className="mt-1 font-heritage text-2xl font-bold text-[#350B0D]">Admin Portal Sign In</h1>
          <p className="mt-1 text-xs text-[#6B5650]">Role-based protected store management</p>
        </div>

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#350B0D]">
              Admin Email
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
              <label className="block text-xs font-bold uppercase tracking-wider text-[#350B0D]">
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

          {error && <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#350B0D] py-3 text-xs font-bold uppercase tracking-wider text-[#E6C58B] hover:bg-[#210607] disabled:opacity-60"
          >
            {loading ? "Verifying Access..." : "Sign In to Admin"}
          </button>
        </form>

        <Link href="/" className="mt-6 block text-center text-xs text-[#6B5650] hover:underline">
          ← Return to Customer Storefront
        </Link>
      </div>
    </div>
  );
}
