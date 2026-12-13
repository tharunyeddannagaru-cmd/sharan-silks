"use client";

import React, { useState } from "react";
import { ShieldCheck } from "lucide-react";
import type { UserRole } from "@/lib/types/database";

interface UserRow {
  id: string;
  email: string;
  full_name: string | null;
  user_roles: Array<{ role: UserRole; is_active: boolean }>;
}

const ROLE_OPTIONS: Array<{ value: UserRole; label: string; scope: string }> = [
  { value: "super_admin", label: "Super Admin", scope: "Full system, settings & RBAC access" },
  { value: "admin", label: "Admin", scope: "Full store operations & team management" },
  { value: "product_manager", label: "Product Manager", scope: "Products, Collections, Occasions, Categories, CMS" },
  { value: "order_manager", label: "Order Manager", scope: "Orders, Shipping, Invoices, Payments, Refunds" },
  { value: "inventory_manager", label: "Inventory Manager", scope: "Stock levels, thresholds & stock reports" },
  { value: "customer_support", label: "Customer Support", scope: "Orders, Customers, Reviews & Notifications" },
  { value: "manager", label: "Store Manager", scope: "General operations across modules" },
  { value: "staff", label: "Staff", scope: "Orders, Customers, Invoices & Reviews" },
  { value: "customer", label: "Customer", scope: "Storefront patron only (no /admin access)" },
];

export function AdminUsersClient({ initialUsers }: { initialUsers: UserRow[] }) {
  const [users, setUsers] = useState(initialUsers);
  const [userId, setUserId] = useState(initialUsers[0]?.id ?? "");
  const [role, setRole] = useState<UserRole>("product_manager");
  const [isActive, setIsActive] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  async function assign(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setMsg(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roleAssignment: { userId, role, isActive } }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setMsg(json.error || "Role update failed.");
      return;
    }
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        const others = u.user_roles.filter((r) => r.role !== role);
        return { ...u, user_roles: [...others, { role, is_active: isActive }] };
      })
    );
    setMsg("User role permissions updated.");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Admin Users & Roles</h1>
        <p className="text-xs text-[#6B5650]">
          Manage role-based permissions enforced on Supabase RLS, proxy middleware, and admin APIs
        </p>
      </div>

      {msg && <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900">{msg}</p>}

      <form
        onSubmit={assign}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-[#C69A50]/35 bg-white p-5 text-xs sm:grid-cols-4 luxury-shadow"
      >
        <select
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          className="sm:col-span-2 rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
        >
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.email} ({u.full_name || "User"})
            </option>
          ))}
        </select>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as UserRole)}
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
        >
          {ROLE_OPTIONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
        <div className="flex items-center justify-between gap-2">
          <label className="flex items-center gap-1.5 font-semibold">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#350B0D]"
            />
            Active
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-lg bg-[#350B0D] px-4 py-2 font-bold uppercase text-[#E6C58B]"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Save
          </button>
        </div>
      </form>

      {/* Role Permission Matrix */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {ROLE_OPTIONS.filter((r) => r.value !== "customer").map((r) => (
          <div key={r.value} className="rounded-xl border border-[#C69A50]/30 bg-white p-4 text-xs">
            <p className="font-bold text-[#350B0D]">{r.label}</p>
            <p className="mt-1 text-[#6B5650]">{r.scope}</p>
          </div>
        ))}
      </div>

      {/* Directory */}
      <div className="overflow-x-auto rounded-2xl border border-[#C69A50]/35 bg-white luxury-shadow">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#C69A50]/30 bg-[#F4EADF] text-[#350B0D]">
            <tr>
              <th className="p-3.5">User</th>
              <th className="p-3.5">Email</th>
              <th className="p-3.5">Active Roles</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-[#F4EADF]">
                <td className="p-3.5 font-semibold text-[#350B0D]">{u.full_name || "Patron"}</td>
                <td className="p-3.5">{u.email}</td>
                <td className="p-3.5">
                  <div className="flex flex-wrap gap-1.5">
                    {u.user_roles
                      .filter((r) => r.is_active)
                      .map((r) => (
                        <span
                          key={r.role}
                          className="rounded-full bg-[#350B0D] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#E6C58B]"
                        >
                          {r.role.replace(/_/g, " ")}
                        </span>
                      ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
