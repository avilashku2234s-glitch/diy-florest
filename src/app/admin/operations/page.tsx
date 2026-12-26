"use client";

import React, { useState, useEffect, useCallback } from "react";
import { formatDate, formatDateTime, formatINR } from "@/lib/utils";
import { useApp } from "@/components/AppProvider";

export default function AdminOperationsPage() {
  const { showToast } = useApp();
  const [tab, setTab] = useState<"custom" | "coupons" | "reviews" | "customers" | "settings" | "audit">("custom");
  const [customOrders, setCustomOrders] = useState<Array<Record<string, unknown>>>([]);
  const [coupons, setCoupons] = useState<Array<Record<string, unknown>>>([]);
  const [reviews, setReviews] = useState<Array<Record<string, unknown>>>([]);
  const [customers, setCustomers] = useState<Array<Record<string, unknown>>>([]);
  const [auditLogs, setAuditLogs] = useState<Array<Record<string, unknown>>>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});

  const [newCoupon, setNewCoupon] = useState({ code: "", discountType: "percent", discountValue: 10, minOrderAmount: 500 });

  const loadTab = useCallback(async (t: typeof tab) => {
    const typeMap = {
      custom: "custom_orders",
      coupons: "coupons",
      reviews: "reviews",
      customers: "customers",
      settings: "settings",
      audit: "audit_logs",
    };
    const res = await fetch(`/api/admin/resources?type=${typeMap[t]}`, { cache: "no-store" });
    if (!res.ok) return;
    const json = (await res.json()) as Record<string, unknown>;
    if (t === "custom") setCustomOrders((json.customOrders as Array<Record<string, unknown>>) || []);
    if (t === "coupons") setCoupons((json.coupons as Array<Record<string, unknown>>) || []);
    if (t === "reviews") setReviews((json.reviews as Array<Record<string, unknown>>) || []);
    if (t === "customers") setCustomers((json.customers as Array<Record<string, unknown>>) || []);
    if (t === "settings") setSettings((json.settings as Record<string, string>) || {});
    if (t === "audit") setAuditLogs((json.logs as Array<Record<string, unknown>>) || []);
  }, []);

  useEffect(() => {
    void loadTab(tab);
  }, [tab, loadTab]);

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/resources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "coupon_create", ...newCoupon }),
    });
    if (res.ok) {
      setNewCoupon({ code: "", discountType: "percent", discountValue: 10, minOrderAmount: 500 });
      showToast("Coupon created.");
      await loadTab("coupons");
    } else showToast("Unable to create coupon.", "error");
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/resources", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "settings", settings }),
    });
    if (res.ok) showToast("Store settings saved.");
    else showToast("Could not save settings.", "error");
  };

  return (
    <div className="space-y-8 max-w-6xl">
      <div>
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">Control Center</p>
        <h1 className="font-serif text-4xl text-[#252525] mt-1">Store & Operations</h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: "custom", label: "Custom Requests" },
          { id: "coupons", label: "Coupons" },
          { id: "reviews", label: "Reviews" },
          { id: "customers", label: "Customers" },
          { id: "settings", label: "Store Settings & Content" },
          { id: "audit", label: "Security Audit Logs" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2 rounded-full text-xs font-medium ${tab === t.id ? "bg-[#344E41] text-[#FAF7F0]" : "bg-[#F3EDE3] text-[#252525]"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "custom" && (
        <div className="space-y-4">
          {customOrders.length === 0 ? (
            <p className="bg-white border border-[#E5DDD0] rounded-2xl p-6 text-sm text-[#5F5A52]">No custom order requests yet.</p>
          ) : (
            customOrders.map((c) => (
              <div key={String(c.id)} className="bg-white border border-[#E5DDD0] rounded-2xl p-5 space-y-2 text-sm">
                <div className="flex justify-between">
                  <p className="font-serif text-2xl text-[#252525]">{String(c.product_type)} — {String(c.customer_name)}</p>
                  <span className="text-xs uppercase px-2.5 py-1 rounded-full bg-[#F3EDE3] h-fit">{String(c.status)}</span>
                </div>
                <p className="text-xs text-[#5F5A52]">{String(c.customer_email)} · {String(c.customer_phone)} · Budget: {String(c.budget_range)} · Colors: {String(c.preferred_colors)}</p>
                <p className="text-[#4A453E]">{String(c.personalization_details)}</p>
                {(c.reference_images as string[])?.length > 0 && (
                  <div className="flex gap-2 pt-2">
                    {(c.reference_images as string[]).map((u) => (
                      <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="w-16 h-16 rounded-lg overflow-hidden border border-[#E5DDD0]">
                        <img src={u} alt="Reference upload" className="w-full h-full object-cover" />
                      </a>
                    ))}
                  </div>
                )}
                <div className="flex gap-2 pt-2">
                  {["reviewing", "quoted", "in_progress", "completed"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={async () => {
                        await fetch("/api/admin/resources", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ type: "custom_order_update", id: c.id, status: st }),
                        });
                        showToast(`Marked ${st}`);
                        await loadTab("custom");
                      }}
                      className="text-xs border border-[#D8CEC0] px-3 py-1 rounded-full hover:bg-[#F3EDE3] capitalize"
                    >
                      {st.replace("_", " ")}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "coupons" && (
        <div className="space-y-5">
          <form onSubmit={createCoupon} className="bg-white border border-[#E5DDD0] rounded-2xl p-5 flex flex-wrap gap-3 items-center">
            <input required placeholder="CODE (e.g. WELCOME10)" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2 text-sm uppercase" />
            <select value={newCoupon.discountType} onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2 text-sm">
              <option value="percent">% Off</option>
              <option value="fixed">Fixed ₹ Off</option>
            </select>
            <input type="number" min={1} placeholder="Value" value={newCoupon.discountValue} onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: Number(e.target.value) })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2 text-sm w-28" />
            <input type="number" min={0} placeholder="Min Order ₹" value={newCoupon.minOrderAmount} onChange={(e) => setNewCoupon({ ...newCoupon, minOrderAmount: Number(e.target.value) })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2 text-sm w-32" />
            <button type="submit" className="bg-[#344E41] text-[#FAF7F0] px-5 py-2 rounded-xl text-sm font-medium">Create Coupon</button>
          </form>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-[#5F5A52]">
                  <th className="p-3.5">Code</th>
                  <th className="p-3.5">Discount</th>
                  <th className="p-3.5">Min Order</th>
                  <th className="p-3.5">Used</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EDE3] text-sm">
                {coupons.map((c) => (
                  <tr key={String(c.id)}>
                    <td className="p-3.5 font-mono font-medium">{String(c.code)}</td>
                    <td className="p-3.5">{c.discount_type === "percent" ? `${c.discount_value}%` : formatINR(Number(c.discount_value))}</td>
                    <td className="p-3.5">{formatINR(Number(c.min_order_amount))}</td>
                    <td className="p-3.5">{String(c.used_count)}</td>
                    <td className="p-3.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch("/api/admin/resources", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ type: "coupon_toggle", id: c.id, isActive: !c.is_active }),
                          });
                          await loadTab("coupons");
                        }}
                        className="text-xs px-3 py-1 rounded-full bg-[#F3EDE3] text-[#344E41]"
                      >
                        {c.is_active ? "Active" : "Paused"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "reviews" && (
        <div className="space-y-3">
          {reviews.length === 0 ? (
            <p className="bg-white border border-[#E5DDD0] rounded-2xl p-6 text-sm text-[#5F5A52]">No customer reviews submitted yet.</p>
          ) : (
            reviews.map((r) => (
              <div key={String(r.id)} className="bg-white border border-[#E5DDD0] rounded-2xl p-5 flex justify-between gap-4">
                <div className="text-sm space-y-1">
                  <p className="font-medium text-[#252525]">{String(r.product_name)} — {String(r.rating)}/5 by {String(r.author_name)}</p>
                  <p className="text-[#4A453E]">{String(r.comment)}</p>
                  <p className="text-xs text-[#5F5A52]">{r.is_approved ? "Published" : "Pending Moderation"}</p>
                </div>
                <div className="flex gap-2 h-fit">
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/admin/resources", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ type: "review_moderate", id: r.id, isApproved: !r.is_approved }),
                      });
                      await loadTab("reviews");
                    }}
                    className="bg-[#344E41] text-[#FAF7F0] px-3 py-1.5 rounded-lg text-xs"
                  >
                    {r.is_approved ? "Hide" : "Approve"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/admin/resources", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ type: "review_moderate", id: r.id, action: "delete" }),
                      });
                      await loadTab("reviews");
                    }}
                    className="bg-[#FDF3F1] text-[#8F2D22] px-3 py-1.5 rounded-lg text-xs"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "customers" && (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-[#5F5A52]">
                <th className="p-3.5">Name</th>
                <th className="p-3.5">Email</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Ref Code</th>
                <th className="p-3.5">Orders</th>
                <th className="p-3.5">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EDE3] text-sm">
              {customers.map((c) => (
                <tr key={String(c.id)}>
                  <td className="p-3.5 font-medium">{String(c.name)}</td>
                  <td className="p-3.5 text-xs text-[#5F5A52]">{String(c.email)}</td>
                  <td className="p-3.5 text-xs capitalize">{String(c.role)}</td>
                  <td className="p-3.5 font-mono text-xs">{String(c.referral_code || "—")}</td>
                  <td className="p-3.5">{String(c.order_count)}</td>
                  <td className="p-3.5 text-xs text-[#5F5A52]">{formatDate(String(c.created_at))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "settings" && (
        <form onSubmit={saveSettings} className="bg-white border border-[#E5DDD0] rounded-3xl p-6 sm:p-8 space-y-4 text-sm">
          <h2 className="font-serif text-2xl text-[#252525]">Store, Content, Shipping & Tax Settings</h2>
          <p className="text-xs text-[#5F5A52]">
            Configure non-secret store details below. Payment/shipping API secrets belong exclusively in server environment variables.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { k: "shop_name", label: "Shop Name (shown at pickup)" },
              { k: "business_address", label: "Full Shop Address (shown on confirmation & invoice)" },
              { k: "shop_landmark", label: "Shop Landmark" },
              { k: "shop_maps_url", label: "Google Maps Location Link (https://maps.google.com/...)" },
              { k: "support_hours", label: "Shop Opening Hours" },
              { k: "contact_phone", label: "Shop Contact Phone" },
              { k: "shop_pickup_note", label: "Pickup Instructions for Customers" },
              { k: "announcement_text", label: "Announcement Bar Text" },
              { k: "hero_heading", label: "Hero Heading" },
              { k: "contact_email", label: "Contact Email" },
              { k: "whatsapp_number", label: "WhatsApp Number (with country code e.g. 9198...)" },
              { k: "gstin", label: "GSTIN (optional — shown on invoice if set)" },
              { k: "tax_rate_percent", label: "Tax Rate % (when enabled)" },
              { k: "instagram_handle", label: "Instagram Handle" },
              { k: "instagram_url", label: "Instagram Profile URL" },
            ].map((field) => (
              <div key={field.k}>
                <label className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">{field.label}</label>
                <input
                  value={settings[field.k] || ""}
                  onChange={(e) => setSettings({ ...settings, [field.k]: e.target.value })}
                  className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5"
                />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-5 text-xs pt-2">
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={settings.cod_enabled === "true"} onChange={(e) => setSettings({ ...settings, cod_enabled: String(e.target.checked) })} className="accent-[#344E41]" /> Cash on Delivery Enabled</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={settings.tax_enabled === "true"} onChange={(e) => setSettings({ ...settings, tax_enabled: String(e.target.checked) })} className="accent-[#344E41]" /> Charge Tax at Checkout</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={settings.announcement_enabled === "true"} onChange={(e) => setSettings({ ...settings, announcement_enabled: String(e.target.checked) })} className="accent-[#344E41]" /> Show Announcement Bar</label>
          </div>
          <button type="submit" className="bg-[#344E41] text-[#FAF7F0] px-7 py-2.5 rounded-full text-sm font-medium">
            Save Store Settings
          </button>
        </form>
      )}

      {tab === "audit" && (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-[#5F5A52]">
                <th className="p-3.5">Timestamp</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Action</th>
                <th className="p-3.5">Entity</th>
                <th className="p-3.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EDE3] text-xs">
              {auditLogs.map((l) => (
                <tr key={String(l.id)}>
                  <td className="p-3.5 whitespace-nowrap">{formatDateTime(String(l.created_at))}</td>
                  <td className="p-3.5">{String(l.actor_role || "system")}</td>
                  <td className="p-3.5 font-medium text-[#344E41]">{String(l.action)}</td>
                  <td className="p-3.5">{String(l.entity_type)}</td>
                  <td className="p-3.5 font-mono text-[11px] max-w-sm truncate">{String(l.details_json)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
