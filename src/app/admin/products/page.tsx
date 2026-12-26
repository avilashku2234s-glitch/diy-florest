"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Plus, Trash2, Edit3, Upload } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { useApp } from "@/components/AppProvider";

interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  sort_order: number;
  is_active: number;
  commission_rate: number | null;
}

interface AdminProduct {
  id: string;
  category_id: string;
  category_name: string;
  sku: string;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  price: number;
  compare_at_price: number | null;
  stock_qty: number;
  low_stock_threshold: number;
  is_made_to_order: number;
  lead_time_days: number;
  is_active: number;
  is_featured: number;
  is_bestseller: number;
  is_new_arrival: number;
  materials: string;
  care_instructions: string;
  commission_type: "percent" | "fixed" | null;
  commission_value: number | null;
  images: Array<{ url: string }>;
}

const EMPTY_FORM = {
  id: "",
  categoryId: "cat_bouquets",
  sku: "",
  name: "",
  shortDescription: "",
  description: "",
  price: 999,
  compareAtPrice: "",
  stockQty: 5,
  lowStockThreshold: 2,
  isMadeToOrder: true,
  leadTimeDays: 3,
  isActive: true,
  isFeatured: false,
  isBestseller: false,
  isNewArrival: true,
  materials: "",
  careInstructions: "",
  imageUrl: "/images/bouquet-rose-tulip.jpg",
  commissionType: "",
  commissionValue: "",
};

export default function AdminProductsPage() {
  const { showToast } = useApp();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatRate, setNewCatRate] = useState("");

  const loadAll = useCallback(async () => {
    const [pRes, cRes] = await Promise.all([
      fetch("/api/admin/products", { cache: "no-store" }),
      fetch("/api/admin/categories", { cache: "no-store" }),
    ]);
    if (pRes.ok) {
      const pJson = (await pRes.json()) as { products: AdminProduct[] };
      setProducts(pJson.products);
    }
    if (cRes.ok) {
      const cJson = (await cRes.json()) as { categories: AdminCategory[] };
      setCategories(cJson.categories);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const uploadImage = async (file: File) => {
    const fd = new FormData();
    fd.set("image", file);
    const res = await fetch("/api/admin/products", { method: "POST", body: fd });
    const data = (await res.json()) as { url?: string; error?: string };
    if (res.ok && data.url) {
      setForm((f) => ({ ...f, imageUrl: data.url! }));
      showToast("Product image uploaded securely.");
    } else {
      showToast(data.error || "Upload failed.", "error");
    }
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...(editing ? { id: form.id } : {}),
        categoryId: form.categoryId,
        sku: form.sku,
        name: form.name,
        shortDescription: form.shortDescription,
        description: form.description,
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
        stockQty: Number(form.stockQty),
        lowStockThreshold: Number(form.lowStockThreshold),
        isMadeToOrder: form.isMadeToOrder,
        leadTimeDays: Number(form.leadTimeDays),
        isActive: form.isActive,
        isFeatured: form.isFeatured,
        isBestseller: form.isBestseller,
        isNewArrival: form.isNewArrival,
        materials: form.materials,
        careInstructions: form.careInstructions,
        imageUrl: form.imageUrl,
        commissionType: form.commissionType === "" ? null : form.commissionType,
        commissionValue: form.commissionValue === "" ? null : Number(form.commissionValue),
      };

      const res = await fetch("/api/admin/products", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(data.error || "Unable to save product.", "error");
        return;
      }
      showToast(editing ? "Product updated." : "Product created.");
      setForm(EMPTY_FORM);
      setEditing(false);
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (p: AdminProduct) => {
    setEditing(true);
    setForm({
      id: p.id,
      categoryId: p.category_id,
      sku: p.sku,
      name: p.name,
      shortDescription: p.short_description,
      description: p.description,
      price: p.price,
      compareAtPrice: p.compare_at_price ? String(p.compare_at_price) : "",
      stockQty: p.stock_qty,
      lowStockThreshold: p.low_stock_threshold,
      isMadeToOrder: Boolean(p.is_made_to_order),
      leadTimeDays: p.lead_time_days,
      isActive: Boolean(p.is_active),
      isFeatured: Boolean(p.is_featured),
      isBestseller: Boolean(p.is_bestseller),
      isNewArrival: Boolean(p.is_new_arrival),
      materials: p.materials,
      careInstructions: p.care_instructions,
      imageUrl: p.images[0]?.url || "/images/bouquet-rose-tulip.jpg",
      commissionType: p.commission_type || "",
      commissionValue: p.commission_value !== null ? String(p.commission_value) : "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteProduct = async (id: string) => {
    const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Product deleted.");
      await loadAll();
    }
  };

  const createCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newCatName,
        commissionRate: newCatRate ? Number(newCatRate) : null,
      }),
    });
    if (res.ok) {
      setNewCatName("");
      setNewCatRate("");
      showToast("Category created.");
      await loadAll();
    }
  };

  return (
    <div className="space-y-8 max-w-6xl">
      <div>
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">Catalog Studio</p>
        <h1 className="font-serif text-4xl text-[#252525] mt-1">Products & Categories</h1>
      </div>

      {/* Add / Edit Product Form */}
      <form onSubmit={saveProduct} className="bg-white border border-[#E5DDD0] rounded-3xl p-6 space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="font-serif text-2xl text-[#252525]">
            {editing ? "Edit Product" : "Add New Product"}
          </h2>
          {editing && (
            <button type="button" onClick={() => { setEditing(false); setForm(EMPTY_FORM); }} className="text-xs text-[#9A3327] hover:underline">
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-sm">
          <input required placeholder="Product Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="lg:col-span-2 bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
          <input required placeholder="SKU (e.g. DF-BQ-009) *" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
          <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5">
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>

          <input required type="number" min={1} placeholder="Price (INR)" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
          <input type="number" min={0} placeholder="Compare Price (optional)" value={form.compareAtPrice} onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
          <input type="number" min={0} placeholder="Stock Qty" value={form.stockQty} onChange={(e) => setForm({ ...form, stockQty: Number(e.target.value) })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
          <input type="number" min={0} placeholder="Lead Time (days)" value={form.leadTimeDays} onChange={(e) => setForm({ ...form, leadTimeDays: Number(e.target.value) })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />

          <input placeholder="Short description" value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} className="sm:col-span-2 bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
          <div className="sm:col-span-2 flex gap-2">
            <input placeholder="Image URL" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} className="flex-1 bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
            <label className="bg-[#F3EDE3] border border-[#D8CEC0] rounded-xl px-3 py-2.5 inline-flex items-center gap-1.5 text-xs cursor-pointer hover:bg-[#E5DDD0] shrink-0">
              <Upload className="w-3.5 h-3.5" /> Upload
              <input type="file" accept="image/jpeg,image/png,image/webp" className="visually-hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadImage(f); }} />
            </label>
          </div>

          <textarea required rows={3} placeholder="Full product description *" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="sm:col-span-2 lg:col-span-4 bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
          <input placeholder="Materials info" value={form.materials} onChange={(e) => setForm({ ...form, materials: e.target.value })} className="sm:col-span-2 bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
          <input placeholder="Care instructions" value={form.careInstructions} onChange={(e) => setForm({ ...form, careInstructions: e.target.value })} className="sm:col-span-2 bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />

          <select value={form.commissionType} onChange={(e) => setForm({ ...form, commissionType: e.target.value })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5">
            <option value="">Referral: Use Category/Default</option>
            <option value="percent">Custom % Commission</option>
            <option value="fixed">Custom Fixed ₹ Commission</option>
          </select>
          <input type="number" min={0} step="0.5" placeholder="Commission Rate/₹" value={form.commissionValue} onChange={(e) => setForm({ ...form, commissionValue: e.target.value })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />

          <div className="sm:col-span-2 flex flex-wrap gap-4 items-center text-xs text-[#252525]">
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={form.isMadeToOrder} onChange={(e) => setForm({ ...form, isMadeToOrder: e.target.checked })} className="accent-[#344E41]" /> Made to Order</label>
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-[#344E41]" /> Active</label>
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} className="accent-[#344E41]" /> Featured</label>
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={form.isBestseller} onChange={(e) => setForm({ ...form, isBestseller: e.target.checked })} className="accent-[#344E41]" /> Best Seller</label>
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={form.isNewArrival} onChange={(e) => setForm({ ...form, isNewArrival: e.target.checked })} className="accent-[#344E41]" /> New Arrival</label>
          </div>
        </div>

        <button type="submit" disabled={saving} className="bg-[#344E41] text-[#FAF7F0] px-7 py-2.5 rounded-full text-sm font-medium inline-flex items-center gap-1.5">
          <Plus className="w-4 h-4" />
          {saving ? "Saving..." : editing ? "Save Changes" : "Add Product"}
        </button>
      </form>

      {/* Product Inventory Table */}
      <div className="table-wrapper">
        <table>
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-[#5F5A52]">
              <th className="p-3.5">Product</th>
              <th className="p-3.5">SKU</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Price</th>
              <th className="p-3.5">Stock / Mode</th>
              <th className="p-3.5">Commission</th>
              <th className="p-3.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3EDE3] text-sm">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="p-3.5">
                  <div className="flex items-center gap-3">
                    <img src={p.images[0]?.url || "/images/bouquet-rose-tulip.jpg"} alt={p.name} className="w-10 h-12 rounded-lg object-cover bg-[#F3EDE3] shrink-0" />
                    <span className="font-medium text-[#252525]">{p.name}</span>
                  </div>
                </td>
                <td className="p-3.5 text-xs text-[#5F5A52]">{p.sku}</td>
                <td className="p-3.5 text-xs">{p.category_name}</td>
                <td className="p-3.5 font-semibold text-[#344E41]">{formatINR(p.price)}</td>
                <td className="p-3.5 text-xs">
                  {p.is_made_to_order ? `Made to Order (${p.lead_time_days}d)` : `${p.stock_qty} in stock`}
                </td>
                <td className="p-3.5 text-xs">
                  {p.commission_type && p.commission_value !== null
                    ? p.commission_type === "percent"
                      ? `${p.commission_value}%`
                      : `₹${p.commission_value}`
                    : "Default"}
                </td>
                <td className="p-3.5">
                  <div className="flex gap-2">
                    <button type="button" onClick={() => startEdit(p)} aria-label={`Edit ${p.name}`} className="p-1.5 text-[#344E41] hover:bg-[#F3EDE3] rounded-lg">
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => void deleteProduct(p.id)} aria-label={`Delete ${p.name}`} className="p-1.5 text-[#9A3327] hover:bg-[#FDF3F1] rounded-lg">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Category Management */}
      <section className="bg-white border border-[#E5DDD0] rounded-3xl p-6 space-y-4">
        <h2 className="font-serif text-2xl text-[#252525]">Manage Categories & Category Commissions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
          {categories.map((c) => (
            <div key={c.id} className="bg-[#FAF7F0] border border-[#E5DDD0] rounded-xl p-3.5 flex justify-between items-center">
              <div>
                <p className="font-medium text-[#252525]">{c.name}</p>
                <p className="text-xs text-[#5F5A52]">/{c.slug}</p>
              </div>
              <span className="text-xs font-medium text-[#344E41]">
                {c.commission_rate !== null ? `${c.commission_rate}% comm.` : "Default"}
              </span>
            </div>
          ))}
        </div>
        <form onSubmit={createCategory} className="flex flex-wrap gap-2.5 pt-2">
          <input required placeholder="New category name" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-full px-4 py-2 text-sm" />
          <input type="number" min={0} max={80} placeholder="Commission % (optional)" value={newCatRate} onChange={(e) => setNewCatRate(e.target.value)} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-full px-4 py-2 text-sm w-48" />
          <button type="submit" className="bg-[#344E41] text-[#FAF7F0] px-5 py-2 rounded-full text-sm font-medium">
            Add Category
          </button>
        </form>
      </section>
    </div>
  );
}
