"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SharanLogoMark } from "@/components/shared/SharanLogoMark";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const supabase = createClient();
      const { error: authErr } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            full_name: fullName,
            phone,
          },
        },
      });
      if (authErr) {
        setError(authErr.message);
      } else {
        setSuccess(
          "Registration successful! Please check your email inbox to verify your account before signing in."
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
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
          <h1 className="mt-2 font-heritage text-3xl font-bold text-[#350B0D]">Create Account</h1>
        </div>

        <form onSubmit={handleRegister} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#350B0D]">
              Full Name
            </label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/45 bg-white px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#350B0D]">
              Phone / WhatsApp Number
            </label>
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="mt-1 w-full rounded-lg border border-[#C69A50]/45 bg-white px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#350B0D]">
              Email Address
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
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#350B0D]">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#C69A50]/45 bg-white px-3.5 py-2.5 text-sm"
            />
          </div>

          {error && <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{error}</p>}
          {success && <p className="rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-800">{success}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#350B0D] py-3 text-xs font-bold uppercase tracking-wider text-[#E6C58B] hover:bg-[#210607] disabled:opacity-60"
          >
            {loading ? "Creating Account..." : "Register"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#6B5650]">
          Already registered?{" "}
          <Link href="/auth/login" className="font-bold text-[#350B0D] hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
