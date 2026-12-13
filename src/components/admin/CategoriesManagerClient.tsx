"use client";

import React, { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { Category } from "@/lib/types/database";

export function CategoriesManagerClient({ initialCategories }: { initialCategories: Category[] }) {
  const [categories, setCategories] = useState(initialCategories);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryType, setCategoryType] = useState<"silk_type" | "occasion" | "collection">("silk_type");
  const [description, setDescription] = useState("");

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    const cleanSlug =
      slug.trim() || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        slug: cleanSlug,
        category_type: categoryType,
        description: description || null,
        display_order: categories.length + 1,
        is_active: true,
      }),
    });
    const json = (await res.json()) as { category?: Category };
    if (res.ok && json.category) {
      setCategories((prev) => [...prev, json.category!]);
      setName("");
      setSlug("");
      setDescription("");
    }
  }

  async function moveOrder(cat: Category, delta: number) {
    const nextOrder = Math.max(0, cat.display_order + delta);
    const res = await fetch("/api/admin/categories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: cat.id, display_order: nextOrder }),
    });
    if (res.ok) {
      setCategories((prev) =>
        prev
          .map((c) => (c.id === cat.id ? { ...c, display_order: nextOrder } : c))
          .sort((a, b) => a.display_order - b.display_order)
      );
    }
  }

  async function toggleActive(cat: Category) {
    const res = await fetch("/api/admin/categories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: cat.id, is_active: !cat.is_active }),
    });
    if (res.ok) {
      setCategories((prev) =>
        prev.map((c) => (c.id === cat.id ? { ...c, is_active: !c.is_active } : c))
      );
    }
  }

  async function deleteCat(id: string) {
    const res = await fetch(`/api/admin/categories?id=${id}`, { method: "DELETE" });
    if (res.ok) setCategories((prev) => prev.filter((c) => c.id !== id));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Category Management</h1>
        <p className="text-xs text-[#6B5650]">Manage occasions, silk weave types, and display ordering</p>
      </div>

      <form
        onSubmit={addCategory}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-[#C69A50]/35 bg-white p-5 sm:grid-cols-5"
      >
        <input
          required
          placeholder="Category Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs"
        />
        <input
          placeholder="Slug (optional)"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs"
        />
        <select
          value={categoryType}
          onChange={(e) => setCategoryType(e.target.value as typeof categoryType)}
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs"
        >
          <option value="silk_type">Silk Type</option>
          <option value="occasion">Occasion</option>
          <option value="collection">Collection</option>
        </select>
        <input
          placeholder="Short description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2 text-xs"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#350B0D] px-4 py-2 text-xs font-bold uppercase text-[#E6C58B]"
        >
          <Plus className="h-4 w-4" />
          Add
        </button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-[#C69A50]/35 bg-white luxury-shadow">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#C69A50]/30 bg-[#F4EADF] text-[#350B0D]">
            <tr>
              <th className="p-3.5">Order</th>
              <th className="p-3.5">Name</th>
              <th className="p-3.5">Type</th>
              <th className="p-3.5">Slug</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((cat) => (
              <tr key={cat.id} className="border-b border-[#F4EADF]">
                <td className="p-3.5 flex items-center gap-1">
                  <span className="w-6 font-bold">{cat.display_order}</span>
                  <button type="button" onClick={() => void moveOrder(cat, -1)} className="p-1">
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => void moveOrder(cat, 1)} className="p-1">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </td>
                <td className="p-3.5 font-semibold text-[#350B0D]">{cat.name}</td>
                <td className="p-3.5 uppercase">{cat.category_type.replace("_", " ")}</td>
                <td className="p-3.5 font-mono text-[11px]">{cat.slug}</td>
                <td className="p-3.5">
                  <button
                    type="button"
                    onClick={() => void toggleActive(cat)}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      cat.is_active ? "bg-emerald-100 text-emerald-800" : "bg-gray-200 text-gray-700"
                    }`}
                  >
                    {cat.is_active ? "Active" : "Disabled"}
                  </button>
                </td>
                <td className="p-3.5 text-right">
                  <button type="button" onClick={() => void deleteCat(cat.id)} className="text-red-700">
                    <Trash2 className="inline h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
