"use client";

import React, { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
      });
      if (error) setErr(error.message);
      else setMsg("Password reset link sent to your email. Open the link in this same browser.");
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Failed to send reset link");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#210607] px-4">
      <div className="w-full max-w-md rounded-2xl border border-[#C69A50]/50 bg-[#F8F2E9] p-8 shadow-2xl">
        <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Reset Password</h1>
        <p className="mt-1 text-xs text-[#6B5650]">Enter your email to receive a password reset link.</p>
        <form onSubmit={handleReset} className="mt-6 space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-[#C69A50]/45 bg-white px-3.5 py-2.5 text-sm"
          />
          {err && <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{err}</p>}
          {msg && <p className="rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-800">{msg}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#350B0D] py-3 text-xs font-bold uppercase tracking-wider text-[#E6C58B] disabled:opacity-60"
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>
        <Link href="/auth/login" className="mt-4 block text-center text-xs text-[#350B0D] underline">
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
