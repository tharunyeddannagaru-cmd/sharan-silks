"use client";

import React, { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, Upload, X } from "lucide-react";
import type { Category } from "@/lib/types/database";

interface SimpleProduct {
  id: string;
  name: string;
  sku: string;
}

export function CategoryCollectionManagerClient({
  mode,
  title,
  subtitle,
  initialCategories,
  allProducts,
  initialAssignments,
}: {
  mode: "collection" | "occasion" | "all";
  title: string;
  subtitle: string;
  initialCategories: Category[];
  allProducts: SimpleProduct[];
  initialAssignments: Record<string, string[]>;
}) {
  const [categories, setCategories] = useState(initialCategories);
  const [assignments, setAssignments] = useState<Record<string, string[]>>(initialAssignments);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [catType, setCatType] = useState<"silk_type" | "occasion" | "collection">(
    mode === "occasion" ? "occasion" : mode === "collection" ? "collection" : "silk_type"
  );
  const [parentId, setParentId] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [description, setDescription] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [uploading, setUploading] = useState(false);

  const [assignModalCat, setAssignModalCat] = useState<Category | null>(null);
  const [selectedProdIds, setSelectedProdIds] = useState<string[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "banners");
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = (await res.json()) as { imageUrl?: string };
      if (res.ok && json.imageUrl) setImageUrl(json.imageUrl);
    } finally {
      setUploading(false);
    }
  }

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const cleanSlug =
      slug.trim() || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        slug: cleanSlug,
        category_type: catType,
        parent_id: parentId || null,
        image_url: imageUrl || null,
        description: description || null,
        seo_title: seoTitle || null,
        seo_description: seoDescription || null,
        display_order: categories.length + 1,
        is_active: true,
        show_on_homepage: mode !== "all",
      }),
    });
    const json = (await res.json()) as { category?: Category; error?: string };
    if (res.ok && json.category) {
      setCategories((prev) => [...prev, json.category!]);
      setName("");
      setSlug("");
      setImageUrl("");
      setDescription("");
      setSeoTitle("");
      setSeoDescription("");
      setMsg("Saved successfully and synced to storefront.");
    } else {
      setMsg(json.error || "Failed to save.");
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
    if (!confirm("Delete this entry?")) return;
    const res = await fetch(`/api/admin/categories?id=${id}`, { method: "DELETE" });
    if (res.ok) setCategories((prev) => prev.filter((c) => c.id !== id));
  }

  async function saveAssignments() {
    if (!assignModalCat) return;
    const res = await fetch("/api/admin/categories/assign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId: assignModalCat.id,
        productIds: selectedProdIds,
      }),
    });
    if (res.ok) {
      setAssignments((prev) => ({ ...prev, [assignModalCat.id]: selectedProdIds }));
      setAssignModalCat(null);
      setMsg("Assigned products updated.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">{title}</h1>
        <p className="text-xs text-[#6B5650]">{subtitle}</p>
      </div>

      {msg && <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900">{msg}</p>}

      <form
        onSubmit={addCategory}
        className="space-y-3 rounded-2xl border border-[#C69A50]/35 bg-white p-5 text-xs luxury-shadow"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <input
            required
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          <input
            placeholder="URL Slug (auto if blank)"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          {mode === "all" ? (
            <select
              value={catType}
              onChange={(e) => setCatType(e.target.value as typeof catType)}
              className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
            >
              <option value="silk_type">Silk Type</option>
              <option value="collection">Collection</option>
              <option value="occasion">Occasion</option>
            </select>
          ) : (
            <input
              disabled
              value={mode === "occasion" ? "OCCASION" : "COLLECTION / SILK"}
              className="rounded-lg border border-[#C69A50]/20 bg-[#F4EADF] px-3 py-2 font-semibold"
            />
          )}
          <select
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          >
            <option value="">No Parent Category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                Parent: {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          <input
            placeholder="SEO Title"
            value={seoTitle}
            onChange={(e) => setSeoTitle(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          <input
            placeholder="SEO Description"
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value)}
            className="rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#350B0D] px-3 py-2 font-semibold">
            <Upload className="h-3.5 w-3.5" />
            {uploading ? "Uploading..." : "Upload Banner / Image"}
            <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
          </label>
          <input
            placeholder="Or paste Image URL"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="flex-1 rounded-lg border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#350B0D] px-5 py-2 font-bold uppercase text-[#E6C58B]"
          >
            <Plus className="h-4 w-4" />
            Create
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-[#C69A50]/35 bg-white luxury-shadow">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#C69A50]/30 bg-[#F4EADF] text-[#350B0D]">
            <tr>
              <th className="p-3.5">Order</th>
              <th className="p-3.5">Image</th>
              <th className="p-3.5">Name & Slug</th>
              <th className="p-3.5">Type</th>
              <th className="p-3.5">Assigned Sarees</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((cat) => (
              <tr key={cat.id} className="border-b border-[#F4EADF]">
                <td className="p-3.5">
                  <div className="flex items-center gap-1">
                    <span className="w-6 font-bold">{cat.display_order}</span>
                    <button type="button" onClick={() => void moveOrder(cat, -1)} className="p-1">
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => void moveOrder(cat, 1)} className="p-1">
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
                <td className="p-3.5">
                  {cat.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cat.image_url} alt={cat.name} className="h-10 w-10 rounded object-cover" />
                  ) : (
                    <span className="text-[#6B5650]">—</span>
                  )}
                </td>
                <td className="p-3.5">
                  <p className="font-bold text-[#350B0D]">{cat.name}</p>
                  <p className="font-mono text-[10px] text-[#6B5650]">/{cat.slug}</p>
                </td>
                <td className="p-3.5 uppercase">{cat.category_type.replace("_", " ")}</td>
                <td className="p-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAssignModalCat(cat);
                      setSelectedProdIds(assignments[cat.id] ?? []);
                    }}
                    className="rounded border border-[#C69A50] px-2.5 py-1 text-[11px] font-semibold text-[#350B0D]"
                  >
                    {(assignments[cat.id] ?? []).length} Products (Assign)
                  </button>
                </td>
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

      {assignModalCat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#C69A50] bg-[#F8F2E9] p-6">
            <div className="mb-4 flex items-center justify-between border-b border-[#C69A50]/30 pb-3">
              <h2 className="font-heritage text-2xl font-bold text-[#350B0D]">
                Assign Sarees to {assignModalCat.name}
              </h2>
              <button type="button" onClick={() => setAssignModalCat(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {allProducts.map((p) => {
                const checked = selectedProdIds.includes(p.id);
                return (
                  <label key={p.id} className="flex items-center gap-2 rounded bg-white p-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedProdIds((prev) =>
                          checked ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                        )
                      }
                      className="accent-[#350B0D]"
                    />
                    <span className="font-semibold text-[#350B0D]">{p.name}</span>
                    <span className="ml-auto font-mono text-[10px] text-[#6B5650]">{p.sku}</span>
                  </label>
                );
              })}
              {allProducts.length === 0 && (
                <p className="text-center text-[#6B5650]">Add products first in Product Management.</p>
              )}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssignModalCat(null)}
                className="rounded-lg border px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void saveAssignments()}
                className="rounded-lg bg-[#350B0D] px-5 py-2 text-xs font-bold uppercase text-[#E6C58B]"
              >
                Save Assignments
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
