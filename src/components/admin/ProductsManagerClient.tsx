"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, Edit3, ExternalLink, Plus, Search, Trash2, Upload, X } from "lucide-react";
import {
  formatINR,
  getEffectivePrice,
  getPrimaryImage,
  getProductStock,
  type Category,
  type Product,
} from "@/lib/types/database";

const SILK_TYPE_OPTIONS = [
  "Kanchipuram Pure Silk",
  "Pure Silk Kanjivaram",
  "Banarasi Pure Silk",
  "Soft Silk Designer",
  "Dharmavaram Pure Silk",
  "Mysore Silk",
  "Gadwal Silk",
  "Uppada Silk",
];

export function ProductsManagerClient({
  initialProducts,
  categories,
}: {
  initialProducts: Array<Product & { product_categories?: Array<{ category_id: string }> }>;
  categories: Category[];
}) {
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Core + Saree-specific fields
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [silkType, setSilkType] = useState("Kanchipuram Pure Silk");
  const [weavingTechnique, setWeavingTechnique] = useState("");
  const [zariType, setZariType] = useState("Pure Gold Zari");
  const [borderDesign, setBorderDesign] = useState("");
  const [blouseDetails, setBlouseDetails] = useState("Unstitched contrasting pure silk blouse piece (0.9m)");
  const [collectionName, setCollectionName] = useState("");
  const [dimensionsText, setDimensionsText] = useState("6.2 meters (with blouse piece)");
  const [careInstructions, setCareInstructions] = useState(
    "Dry clean only. Store wrapped in breathable muslin away from direct sunlight."
  );
  const [primaryColor, setPrimaryColor] = useState("");
  const [colorFamily, setColorFamily] = useState("");
  const [occasionTags, setOccasionTags] = useState("wedding, bridal");
  const [originalPrice, setOriginalPrice] = useState("");
  const [discountedPrice, setDiscountedPrice] = useState("");
  const [stockQty, setStockQty] = useState("5");
  const [shortDesc, setShortDesc] = useState("");
  const [description, setDescription] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [selectedCatIds, setSelectedCatIds] = useState<string[]>([]);
  const [images, setImages] = useState<
    Array<{ image_url: string; storage_path?: string | null; is_primary?: boolean }>
  >([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [variantName, setVariantName] = useState("");
  const [variantSku, setVariantSku] = useState("");
  const [variants, setVariants] = useState<
    Array<{ sku: string; variant_name: string; stock_quantity: number }>
  >([]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.silk_type.toLowerCase().includes(q)
    );
  }, [products, search]);

  function openNew() {
    setEditingId(null);
    setSku("");
    setName("");
    setSlug("");
    setSilkType("Kanchipuram Pure Silk");
    setWeavingTechnique("");
    setZariType("Pure Gold Zari");
    setBorderDesign("");
    setBlouseDetails("Unstitched contrasting pure silk blouse piece (0.9m)");
    setCollectionName("");
    setDimensionsText("6.2 meters (with blouse piece)");
    setCareInstructions("Dry clean only. Store wrapped in breathable muslin away from direct sunlight.");
    setPrimaryColor("");
    setColorFamily("");
    setOccasionTags("wedding, festive");
    setOriginalPrice("");
    setDiscountedPrice("");
    setStockQty("5");
    setShortDesc("");
    setDescription("");
    setIsFeatured(false);
    setIsNewArrival(true);
    setIsBestSeller(false);
    setIsPublished(true);
    setSelectedCatIds([]);
    setImages([]);
    setVariants([]);
    setModalOpen(true);
  }

  function openEdit(p: Product & { product_categories?: Array<{ category_id: string }> }) {
    setEditingId(p.id);
    setSku(p.sku);
    setName(p.name);
    setSlug(p.slug);
    setSilkType(p.silk_type);
    setWeavingTechnique(p.weaving_technique ?? "");
    setZariType(p.zari_type ?? "");
    setBorderDesign(p.border_design ?? "");
    setBlouseDetails(p.blouse_details ?? "");
    setCollectionName(p.collection_name ?? "");
    setDimensionsText(p.dimensions_text ?? "6.2 meters (with blouse piece)");
    setCareInstructions(p.care_instructions ?? "");
    setPrimaryColor(p.primary_color ?? "");
    setColorFamily(p.color_family ?? "");
    setOccasionTags((p.occasion_tags ?? []).join(", "));
    setOriginalPrice(String(p.original_price));
    setDiscountedPrice(p.discounted_price !== null ? String(p.discounted_price) : "");
    setStockQty(String(getProductStock(p)));
    setShortDesc(p.short_description ?? "");
    setDescription(p.description ?? "");
    setIsFeatured(p.is_featured);
    setIsNewArrival(p.is_new_arrival);
    setIsBestSeller(Boolean(p.is_best_seller));
    setIsPublished(p.is_published);
    setSelectedCatIds((p.product_categories ?? []).map((c) => c.category_id));
    setImages(
      (p.product_images ?? []).map((img) => ({
        image_url: img.image_url,
        storage_path: img.storage_path,
        is_primary: img.is_primary,
      }))
    );
    setVariants(
      (p.product_variants ?? []).map((v) => ({
        sku: v.sku,
        variant_name: v.variant_name,
        stock_quantity: v.stock_quantity,
      }))
    );
    setModalOpen(true);
  }

  async function refreshList() {
    const refreshRes = await fetch("/api/admin/products");
    if (refreshRes.ok) {
      const rJson = (await refreshRes.json()) as { products: typeof initialProducts };
      setProducts(rJson.products);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files?.length) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("bucket", "product-images");
        const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
        const json = (await res.json()) as { imageUrl?: string; storagePath?: string; error?: string };
        if (res.ok && json.imageUrl) {
          setImages((prev) => [
            ...prev,
            { image_url: json.imageUrl!, storage_path: json.storagePath, is_primary: prev.length === 0 },
          ]);
        } else {
          setMessage(json.error || "Image upload failed.");
        }
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    const cleanSlug =
      slug.trim() ||
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

    const payload = {
      sku: sku.trim(),
      name: name.trim(),
      slug: cleanSlug,
      silk_type: silkType,
      weaving_technique: weavingTechnique || null,
      zari_type: zariType || null,
      border_design: borderDesign || null,
      blouse_details: blouseDetails || null,
      collection_name: collectionName || null,
      dimensions_text: dimensionsText || null,
      care_instructions: careInstructions || null,
      primary_color: primaryColor || null,
      color_family: colorFamily || primaryColor || null,
      occasion_tags: occasionTags
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
      original_price: Number(originalPrice),
      discounted_price: discountedPrice ? Number(discountedPrice) : null,
      short_description: shortDesc || null,
      description: description || null,
      is_featured: isFeatured,
      is_new_arrival: isNewArrival,
      is_best_seller: isBestSeller,
      is_published: isPublished,
      category_ids: selectedCatIds,
      images,
      variants,
      ...(editingId ? { stock_quantity: Number(stockQty) } : { initial_stock: Number(stockQty) }),
    };

    try {
      const url = editingId ? `/api/admin/products/${editingId}` : "/api/admin/products";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMessage(json.error || "Failed to save product.");
      } else {
        setModalOpen(false);
        setMessage("Product saved and synchronized to storefront.");
        router.refresh();
        await refreshList();
      }
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(p: Product) {
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: !p.is_published }),
    });
    if (res.ok) {
      setProducts((prev) =>
        prev.map((x) => (x.id === p.id ? { ...x, is_published: !x.is_published } : x))
      );
    }
  }

  async function duplicateProduct(p: Product & { product_categories?: Array<{ category_id: string }> }) {
    const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sku: `${p.sku}-${suffix}`,
        name: `${p.name} (Copy)`,
        slug: `${p.slug}-${suffix.toLowerCase()}`,
        silk_type: p.silk_type,
        weaving_technique: p.weaving_technique,
        zari_type: p.zari_type,
        border_design: p.border_design,
        blouse_details: p.blouse_details,
        collection_name: p.collection_name,
        dimensions_text: p.dimensions_text,
        care_instructions: p.care_instructions,
        primary_color: p.primary_color,
        color_family: p.color_family,
        occasion_tags: p.occasion_tags,
        original_price: Number(p.original_price),
        discounted_price: p.discounted_price !== null ? Number(p.discounted_price) : null,
        short_description: p.short_description,
        description: p.description,
        is_featured: p.is_featured,
        is_new_arrival: p.is_new_arrival,
        is_best_seller: Boolean(p.is_best_seller),
        is_published: false,
        initial_stock: getProductStock(p),
        category_ids: (p.product_categories ?? []).map((c) => c.category_id),
        images: (p.product_images ?? []).map((img) => ({
          image_url: img.image_url,
          storage_path: img.storage_path,
          is_primary: img.is_primary,
        })),
      }),
    });
    if (res.ok) {
      setMessage(`Duplicated "${p.name}" as draft.`);
      await refreshList();
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this saree permanently? This action cannot be undone.")) return;
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Product Management</h1>
          <p className="text-xs text-[#6B5650]">
            Add, edit, duplicate, publish, and manage pure silk saree specifications
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-lg bg-[#350B0D] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#E6C58B]"
        >
          <Plus className="h-4 w-4" />
          Add Saree
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C69A50]" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products by name, SKU, or silk type..."
          className="w-full rounded-xl border border-[#C69A50]/40 bg-white py-2.5 pl-9 pr-4 text-xs"
        />
      </div>

      {message && <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900">{message}</p>}

      <div className="overflow-x-auto rounded-2xl border border-[#C69A50]/35 bg-white luxury-shadow">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#C69A50]/30 bg-[#F4EADF] text-[#350B0D]">
            <tr>
              <th className="p-3.5">Saree</th>
              <th className="p-3.5">SKU</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Orig / Selling</th>
              <th className="p-3.5">Discount</th>
              <th className="p-3.5">Stock</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Created</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => {
              const thumb = getPrimaryImage(p);
              const sellPrice = getEffectivePrice(p);
              const discPct =
                Number(p.original_price) > 0 && sellPrice < Number(p.original_price)
                  ? Math.round(((Number(p.original_price) - sellPrice) / Number(p.original_price)) * 100)
                  : 0;
              return (
                <tr key={p.id} className="border-b border-[#F4EADF]">
                  <td className="p-3.5">
                    <div className="flex items-center gap-2.5">
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={thumb} alt={p.name} className="h-10 w-10 rounded object-cover" />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded bg-[#350B0D] text-[9px] text-[#E6C58B]">
                          SILK
                        </div>
                      )}
                      <div>
                        <p className="font-semibold text-[#350B0D]">{p.name}</p>
                        <div className="flex gap-1 text-[9px] uppercase">
                          {p.is_featured && <span className="text-[#C69A50] font-bold">Featured</span>}
                          {p.is_best_seller && <span className="text-emerald-700 font-bold">Best Seller</span>}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="p-3.5 font-mono text-[11px]">{p.sku}</td>
                  <td className="p-3.5">{p.silk_type}</td>
                  <td className="p-3.5">
                    <span className="font-bold text-[#350B0D]">{formatINR(sellPrice)}</span>
                    {discPct > 0 && (
                      <span className="block text-[10px] text-[#6B5650] line-through">
                        {formatINR(Number(p.original_price))}
                      </span>
                    )}
                  </td>
                  <td className="p-3.5">{discPct > 0 ? `${discPct}%` : "—"}</td>
                  <td className="p-3.5 font-bold">{getProductStock(p)}</td>
                  <td className="p-3.5">
                    <button
                      type="button"
                      onClick={() => void togglePublish(p)}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        p.is_published
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-gray-200 text-gray-700"
                      }`}
                    >
                      {p.is_published ? "Published" : "Unpublished"}
                    </button>
                  </td>
                  <td className="p-3.5 text-[#6B5650]">
                    {new Date(p.created_at).toLocaleDateString("en-IN")}
                  </td>
                  <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                    <Link
                      href={`/products/${p.slug}`}
                      target="_blank"
                      title="Preview on storefront"
                      className="inline-flex items-center rounded border border-[#C69A50]/50 p-1.5 text-[#350B0D]"
                    >
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                    <button
                      type="button"
                      title="Duplicate"
                      onClick={() => void duplicateProduct(p)}
                      className="inline-flex items-center rounded border border-[#C69A50]/50 p-1.5 text-[#350B0D]"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="inline-flex items-center gap-1 rounded border border-[#C69A50] px-2 py-1 text-[#350B0D]"
                    >
                      <Edit3 className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(p.id)}
                      className="inline-flex items-center rounded border border-red-200 p-1.5 text-red-700"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={9} className="p-8 text-center text-[#6B5650]">
                  No sarees found. Click &ldquo;Add Saree&rdquo; to create your first product.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#C69A50] bg-[#F8F2E9] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#C69A50]/30 pb-3">
              <h2 className="font-heritage text-2xl font-bold text-[#350B0D]">
                {editingId ? "Edit Pure Silk Saree" : "Add New Pure Silk Saree"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="h-5 w-5 text-[#350B0D]" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="font-semibold">SKU *</label>
                  <input
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="SS-KANCHI-001"
                    className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-semibold">Saree Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Kanchipuram Pure Silk Mango Butta Saree"
                    className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold">URL Slug</label>
                  <input
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="auto-generated"
                    className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold">Silk Type *</label>
                  <select
                    value={silkType}
                    onChange={(e) => setSilkType(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
                  >
                    {SILK_TYPE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold">Collection Name</label>
                  <input
                    value={collectionName}
                    onChange={(e) => setCollectionName(e.target.value)}
                    placeholder="Korvai Silk / Royal Bridal"
                    className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold">Original Price (INR) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold">Selling / Discounted Price (INR)</label>
                  <input
                    type="number"
                    min={0}
                    value={discountedPrice}
                    onChange={(e) => setDiscountedPrice(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold">Stock Quantity *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
                  />
                </div>
              </div>

              {/* Saree-Specific Attributes */}
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#C69A50]/35 bg-white p-4 sm:grid-cols-3">
                <p className="sm:col-span-3 font-bold uppercase tracking-wider text-[#350B0D]">
                  Saree Craft & Attribute Details
                </p>
                <input
                  placeholder="Weaving Technique (e.g. Handloom Korvai)"
                  value={weavingTechnique}
                  onChange={(e) => setWeavingTechnique(e.target.value)}
                  className="rounded border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
                />
                <input
                  placeholder="Zari Type (e.g. Pure Gold Zari)"
                  value={zariType}
                  onChange={(e) => setZariType(e.target.value)}
                  className="rounded border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
                />
                <input
                  placeholder="Border Design (e.g. Temple Zari Border)"
                  value={borderDesign}
                  onChange={(e) => setBorderDesign(e.target.value)}
                  className="rounded border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
                />
                <input
                  placeholder="Saree Colour (e.g. Crimson Red)"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="rounded border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
                />
                <input
                  placeholder="Blouse Details"
                  value={blouseDetails}
                  onChange={(e) => setBlouseDetails(e.target.value)}
                  className="rounded border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
                />
                <input
                  placeholder="Dimensions (e.g. 6.2m with blouse)"
                  value={dimensionsText}
                  onChange={(e) => setDimensionsText(e.target.value)}
                  className="rounded border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
                />
                <input
                  placeholder="Occasion Tags (wedding, bridal, festive)"
                  value={occasionTags}
                  onChange={(e) => setOccasionTags(e.target.value)}
                  className="sm:col-span-3 rounded border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
                />
                <input
                  placeholder="Product Care Instructions"
                  value={careInstructions}
                  onChange={(e) => setCareInstructions(e.target.value)}
                  className="sm:col-span-3 rounded border border-[#C69A50]/40 bg-[#F8F2E9] px-3 py-2"
                />
              </div>

              <div>
                <label className="font-semibold">Short Description</label>
                <input
                  value={shortDesc}
                  onChange={(e) => setShortDesc(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
                />
              </div>

              <div>
                <label className="font-semibold">Full Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#C69A50]/40 bg-white px-3 py-2"
                />
              </div>

              {/* Categories */}
              <div>
                <label className="font-semibold">Assign Categories / Collections / Occasions</label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {categories.map((cat) => {
                    const checked = selectedCatIds.includes(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          setSelectedCatIds((prev) =>
                            checked ? prev.filter((id) => id !== cat.id) : [...prev, cat.id]
                          )
                        }
                        className={`rounded-full border px-3 py-1 ${
                          checked
                            ? "border-[#350B0D] bg-[#350B0D] text-[#E6C58B]"
                            : "border-[#C69A50]/40 bg-white"
                        }`}
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Images */}
              <div className="rounded-xl border border-[#C69A50]/40 bg-white p-4 space-y-3">
                <label className="block font-semibold">Product Images (Supabase Storage or URL)</label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#350B0D] px-3.5 py-2 font-semibold text-[#E6C58B]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploading ? "Uploading..." : "Upload Files"}</span>
                    <input type="file" multiple accept="image/*" onChange={handleFileUpload} className="hidden" />
                  </label>
                  <div className="flex flex-1 gap-2">
                    <input
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="Or paste image URL..."
                      className="flex-1 rounded-lg border border-[#C69A50]/40 px-3 py-1.5"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!imageUrlInput.trim()) return;
                        setImages((prev) => [
                          ...prev,
                          { image_url: imageUrlInput.trim(), is_primary: prev.length === 0 },
                        ]);
                        setImageUrlInput("");
                      }}
                      className="rounded-lg border border-[#350B0D] px-3 py-1.5 font-semibold"
                    >
                      Add URL
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {images.map((img, i) => (
                    <div key={i} className="relative h-16 w-14 overflow-hidden rounded border border-[#C69A50]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.image_url} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                        className="absolute right-0 top-0 bg-black/70 px-1 text-[10px] text-white"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Variants */}
              <div className="rounded-xl border border-[#C69A50]/40 bg-white p-4 space-y-2">
                <label className="block font-semibold">Variants (Optional)</label>
                <div className="flex gap-2">
                  <input
                    placeholder="Variant SKU"
                    value={variantSku}
                    onChange={(e) => setVariantSku(e.target.value)}
                    className="w-1/3 rounded border border-[#C69A50]/40 px-2.5 py-1.5"
                  />
                  <input
                    placeholder="Variant Name (e.g. Emerald Gold Border)"
                    value={variantName}
                    onChange={(e) => setVariantName(e.target.value)}
                    className="flex-1 rounded border border-[#C69A50]/40 px-2.5 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!variantSku || !variantName) return;
                      setVariants((prev) => [
                        ...prev,
                        { sku: variantSku, variant_name: variantName, stock_quantity: Number(stockQty || 1) },
                      ]);
                      setVariantSku("");
                      setVariantName("");
                    }}
                    className="rounded bg-[#C69A50] px-3 py-1.5 font-bold text-[#210607]"
                  >
                    Add
                  </button>
                </div>
                {variants.map((v, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded bg-[#F8F2E9] px-3 py-1">
                    <span>
                      {v.sku} — {v.variant_name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-red-700"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              {/* Flags */}
              <div className="flex flex-wrap gap-6 pt-1">
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="accent-[#350B0D]"
                  />
                  Published on Website
                </label>
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="accent-[#350B0D]"
                  />
                  Featured Collection
                </label>
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={isNewArrival}
                    onChange={(e) => setIsNewArrival(e.target.checked)}
                    className="accent-[#350B0D]"
                  />
                  New Arrival
                </label>
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={isBestSeller}
                    onChange={(e) => setIsBestSeller(e.target.checked)}
                    className="accent-[#350B0D]"
                  />
                  Best Seller
                </label>
              </div>

              <div className="flex justify-end gap-3 border-t border-[#C69A50]/30 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-[#350B0D]/40 px-4 py-2 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#350B0D] px-6 py-2 font-bold uppercase tracking-wider text-[#E6C58B]"
                >
                  {saving ? "Saving..." : "Save Saree"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
