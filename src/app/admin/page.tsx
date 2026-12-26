"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { formatDate, formatINR } from "@/lib/utils";
import { AlertTriangle, CheckCircle2, ShieldAlert } from "lucide-react";

interface OverviewData {
  stats: {
    totalOrders: number;
    totalRevenue: number;
    pendingOrders: number;
    completedOrders: number;
    totalProducts: number;
    lowStockCount: number;
    newCustomers: number;
    customRequestsCount: number;
    pendingReviews: number;
    pendingCommissions: number;
  };
  lowStockProducts: Array<{ id: string; name: string; sku: string; stock_qty: number }>;
  recentOrders: Array<{
    id: string;
    order_number: string;
    customer_name: string;
    total_amount: number;
    order_status: string;
    payment_status: string;
    created_at: string;
  }>;
  integrations: {
    razorpayConfigured: boolean;
    razorpayWebhookConfigured: boolean;
    razorpayMode: string;
    shiprocketConfigured: boolean;
    shiprocketMode: string;
    whatsappApiConfigured: boolean;
    supabaseConfigured: boolean;
  };
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);

  useEffect(() => {
    fetch("/api/admin/overview", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setData(d as OverviewData))
      .catch(() => {});
  }, []);

  if (!data) {
    return <div className="py-12 text-sm text-[#5F5A52]">Loading live store metrics...</div>;
  }

  const kpis = [
    { label: "Total Orders", val: String(data.stats.totalOrders) },
    { label: "Total Revenue", val: formatINR(data.stats.totalRevenue) },
    { label: "Pending Orders", val: String(data.stats.pendingOrders) },
    { label: "Completed Orders", val: String(data.stats.completedOrders) },
    { label: "Active Products", val: String(data.stats.totalProducts) },
    { label: "Low Stock Alerts", val: String(data.stats.lowStockCount) },
    { label: "Registered Customers", val: String(data.stats.newCustomers) },
    { label: "Custom Requests", val: String(data.stats.customRequestsCount) },
  ];

  return (
    <div className="space-y-8 max-w-6xl">
      <div>
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">
          Live Database Metrics
        </p>
        <h1 className="font-serif text-4xl text-[#252525] mt-1">Dashboard Overview</h1>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white border border-[#E5DDD0] rounded-2xl p-5 space-y-1">
            <p className="text-[11px] uppercase tracking-wider text-[#5F5A52]">{k.label}</p>
            <p className="font-serif text-3xl font-semibold text-[#344E41]">{k.val}</p>
          </div>
        ))}
      </div>

      {/* Integration Status Banner (Never displays secret keys!) */}
      <section className="bg-[#F3EDE3]/80 border border-[#E5DDD0] rounded-3xl p-6 space-y-4">
        <h2 className="font-serif text-2xl text-[#252525]">Integration Status (Server Env)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {[
            { name: "Razorpay Payments", ok: data.integrations.razorpayConfigured, label: data.integrations.razorpayMode.toUpperCase() },
            { name: "Shiprocket Courier", ok: data.integrations.shiprocketConfigured, label: data.integrations.shiprocketMode.toUpperCase() },
            { name: "WhatsApp Cloud API", ok: data.integrations.whatsappApiConfigured, label: data.integrations.whatsappApiConfigured ? "LIVE" : "UNCONFIGURED" },
            { name: "Supabase Cloud DB", ok: data.integrations.supabaseConfigured, label: data.integrations.supabaseConfigured ? "CONFIGURED" : "LOCAL SQLITE" },
          ].map((i) => (
            <div key={i.name} className="bg-[#FAF7F0] border border-[#E5DDD0] rounded-xl p-3.5 flex items-center justify-between gap-2">
              <span className="font-medium text-[#252525]">{i.name}</span>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold ${i.ok ? "bg-[#E6EFE8] text-[#344E41]" : "bg-[#FCEEE4] text-[#9B5125]"}`}>
                {i.ok ? <CheckCircle2 className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
                {i.label}
              </span>
            </div>
          ))}
        </div>
        <p className="text-xs text-[#5F5A52]">
          API secrets are kept exclusively in server environment variables and are never shown or editable in the browser.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Orders */}
        <section className="lg:col-span-8 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="font-serif text-2xl text-[#252525]">Recent Orders</h2>
            <Link href="/admin/orders" className="text-xs font-medium text-[#344E41] hover:underline">
              Manage all orders →
            </Link>
          </div>
          {data.recentOrders.length === 0 ? (
            <p className="bg-white border border-[#E5DDD0] rounded-2xl p-6 text-sm text-[#5F5A52]">
              No orders recorded yet. Real orders placed via checkout will appear here automatically.
            </p>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-[#5F5A52]">
                    <th className="p-3.5">Order</th>
                    <th className="p-3.5">Customer</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Total</th>
                    <th className="p-3.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EDE3] text-sm">
                  {data.recentOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="p-3.5 font-medium">{o.order_number}</td>
                      <td className="p-3.5">{o.customer_name}</td>
                      <td className="p-3.5 capitalize">{o.order_status.replace(/_/g, " ")}</td>
                      <td className="p-3.5 font-semibold text-[#344E41]">{formatINR(o.total_amount)}</td>
                      <td className="p-3.5 text-xs text-[#5F5A52]">{formatDate(o.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Action Alerts */}
        <section className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5 space-y-3">
            <h2 className="font-serif text-xl text-[#252525]">Pending Actions</h2>
            <ul className="space-y-2 text-sm">
              <li className="flex justify-between">
                <Link href="/admin/operations" className="text-[#344E41] hover:underline">Custom Order Requests</Link>
                <span className="font-semibold">{data.stats.customRequestsCount}</span>
              </li>
              <li className="flex justify-between">
                <Link href="/admin/operations" className="text-[#344E41] hover:underline">Pending Reviews</Link>
                <span className="font-semibold">{data.stats.pendingReviews}</span>
              </li>
              <li className="flex justify-between">
                <Link href="/admin/referrals" className="text-[#344E41] hover:underline">Pending Commissions</Link>
                <span className="font-semibold">{formatINR(data.stats.pendingCommissions)}</span>
              </li>
            </ul>
          </div>

          {data.lowStockProducts.length > 0 && (
            <div className="bg-[#FCEEE4] border border-[#E7C6AE] rounded-2xl p-5 space-y-2">
              <p className="text-xs font-semibold text-[#8F4329] inline-flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" /> Low Stock Ready-to-Ship
              </p>
              <ul className="text-xs text-[#4A453E] space-y-1">
                {data.lowStockProducts.map((p) => (
                  <li key={p.id} className="flex justify-between">
                    <span className="truncate pr-2">{p.name}</span>
                    <span className="font-semibold">{p.stock_qty} left</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
