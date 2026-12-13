"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { EmailOtpType } from "@supabase/supabase-js";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    let active = true;
    async function establishRecoverySession() {
      try {
        const supabase = createClient();
        const url = new URL(window.location.href);
        const errorParam = url.searchParams.get("error") || url.searchParams.get("error_description");
        if (errorParam && active) {
          setErr(errorParam);
        }

        const code = url.searchParams.get("code");
        const tokenHash = url.searchParams.get("token_hash");
        const type = url.searchParams.get("type") as EmailOtpType | null;

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error && active) setErr(error.message);
        } else if (tokenHash && type) {
          const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
          if (error && active) setErr(error.message);
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (active) {
          setHasSession(Boolean(session));
          setChecking(false);
        }
      } catch (e) {
        if (active) {
          setErr(e instanceof Error ? e.message : "Unable to verify reset link.");
          setChecking(false);
        }
      }
    }
    void establishRecoverySession();
    return () => {
      active = false;
    };
  }, []);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);

    if (password !== confirmPassword) {
      setErr("Passwords do not match.");
      return;
    }

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) setErr(error.message);
      else {
        setMsg("Password updated successfully! Redirecting to sign in...");
        setTimeout(() => router.push("/auth/login"), 1500);
      }
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Failed to update password");
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#210607] px-4">
      <div className="w-full max-w-md rounded-2xl border border-[#C69A50]/50 bg-[#F8F2E9] p-8 shadow-2xl">
        <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Set New Password</h1>

        {checking ? (
          <p className="mt-4 text-xs text-[#6B5650]">Verifying your password reset link...</p>
        ) : !hasSession ? (
          <div className="mt-4 space-y-4">
            <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700">
              {err ||
                "Reset session missing or link expired. Make sure your Supabase Redirect URLs allow http://localhost:3001/auth/callback and http://localhost:3001/auth/reset-password, then request a new link."}
            </p>
            <Link
              href="/auth/forgot-password"
              className="block w-full rounded-lg bg-[#350B0D] py-3 text-center text-xs font-bold uppercase tracking-wider text-[#E6C58B]"
            >
              Request New Reset Link
            </Link>
          </div>
        ) : (
          <form onSubmit={handleUpdate} className="mt-6 space-y-4">
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password (min 6 characters)"
              className="w-full rounded-lg border border-[#C69A50]/45 bg-white px-3.5 py-2.5 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full rounded-lg border border-[#C69A50]/45 bg-white px-3.5 py-2.5 text-sm"
            />
            {err && <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{err}</p>}
            {msg && <p className="rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-800">{msg}</p>}
            <button
              type="submit"
              className="w-full rounded-lg bg-[#350B0D] py-3 text-xs font-bold uppercase tracking-wider text-[#E6C58B]"
            >
              Update Password
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
