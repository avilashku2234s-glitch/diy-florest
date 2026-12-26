"use client";

import React, { useState, useEffect, useCallback } from "react";
import { UserPlus, Check, X, ShieldCheck } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { useApp } from "@/components/AppProvider";

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "customer" | "admin";
  is_active: number;
  approval_status: "pending" | "approved" | "rejected";
  referral_code: string;
  custom_commission_type: "percent" | "fixed" | null;
  custom_commission_value: number | null;
  cash_collection_requested: number;
  order_count: number;
  referral_count: number;
  pending_commission: number;
  available_commission: number;
  cash_collected_total: number;
  order_credit_used: number;
}

export default function AdminUsersPage() {
  const { showToast } = useApp();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "customer" as "customer" | "admin",
    customCommissionType: "",
    customCommissionValue: "",
  });
  const [busy, setBusy] = useState(false);
  const [rateEdits, setRateEdits] = useState<Record<string, { type: string; value: string }>>({});

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/users", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as { users: AdminUserRow[] };
      setUsers(json.users);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
          role: form.role,
          customCommissionType: form.customCommissionType || null,
          customCommissionValue:
            form.customCommissionValue !== "" ? Number(form.customCommissionValue) : null,
        }),
      });
      const json = (await res.json()) as { error?: string; user?: { referral_code: string } };
      if (!res.ok) {
        showToast(json.error || "Unable to create account.", "error");
        return;
      }
      showToast(`Account created! Referral code: ${json.user?.referral_code || "assigned"}`);
      setForm({
        name: "",
        email: "",
        phone: "",
        password: "",
        role: "customer",
        customCommissionType: "",
        customCommissionValue: "",
      });
      await load();
    } finally {
      setBusy(false);
    }
  };

  const act = async (payload: Record<string, unknown>, okMsg: string) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast(json.error || "Action failed.", "error");
      return;
    }
    showToast(okMsg);
    await load();
  };

  const markCollected = async (userId: string, name: string) => {
    const res = await fetch("/api/admin/referrals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "mark_customer_collected",
        referrerUserId: userId,
        note: `Cash handed over to ${name} at shop counter.`,
      }),
    });
    const json = (await res.json()) as { collectedAmount?: number; error?: string };
    if (!res.ok) {
      showToast(json.error || "No available commission.", "error");
      return;
    }
    showToast(`Marked ${formatINR(json.collectedAmount || 0)} collected — balance is now ₹0!`);
    await load();
  };

  return (
    <div className="space-y-8 max-w-6xl">
      <div>
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">
          Admin-Only Account Authority
        </p>
        <h1 className="font-serif text-4xl text-[#252525] mt-1">
          Users, Approvals & Custom Commission Rates
        </h1>
      </div>

      {/* Create New Customer or Admin Directly */}
      <form onSubmit={createUser} className="bg-white border border-[#E5DDD0] rounded-3xl p-6 space-y-4">
        <h2 className="font-serif text-2xl text-[#252525] inline-flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-[#344E41]" />
          Create New Customer or Admin Account
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          <input required placeholder="Full Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
          <input required type="email" placeholder="Email Address *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
          <input placeholder="Mobile Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
          <input required type="password" minLength={8} placeholder="Password (8+ chars) *" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as "customer" | "admin" })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5">
            <option value="customer">Role: Customer</option>
            <option value="admin">Role: Admin</option>
          </select>
          <select value={form.customCommissionType} onChange={(e) => setForm({ ...form, customCommissionType: e.target.value })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5">
            <option value="">Commission: Global Default</option>
            <option value="percent">Custom % Commission</option>
            <option value="fixed">Custom Fixed ₹ / item</option>
          </select>
          <input type="number" min={0} step="0.5" placeholder="Rate (% or ₹)" value={form.customCommissionValue} onChange={(e) => setForm({ ...form, customCommissionValue: e.target.value })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
          <button type="submit" disabled={busy} className="bg-[#344E41] text-[#FAF7F0] rounded-xl py-2.5 font-medium hover:bg-[#283D33]">
            {busy ? "Creating..." : "Create Account"}
          </button>
        </div>
      </form>

      {/* Users Directory & Approvals */}
      <div className="space-y-4">
        {users.map((u) => {
          const edit = rateEdits[u.id] || {
            type: u.custom_commission_type || "",
            value: u.custom_commission_value !== null ? String(u.custom_commission_value) : "",
          };
          return (
            <article key={u.id} className="bg-white border border-[#E5DDD0] rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap justify-between items-start gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-serif text-2xl text-[#252525]">{u.name}</h3>
                    <span className="text-[11px] uppercase px-2.5 py-0.5 rounded-full bg-[#F3EDE3] text-[#344E41] font-medium">
                      {u.role}
                    </span>
                    <span
                      className={`text-[11px] uppercase px-2.5 py-0.5 rounded-full font-semibold ${
                        u.approval_status === "pending"
                          ? "bg-[#FCEEE4] text-[#9B5125]"
                          : u.approval_status === "rejected"
                          ? "bg-[#FDF3F1] text-[#8F2D22]"
                          : "bg-[#E6EFE8] text-[#344E41]"
                      }`}
                    >
                      {u.approval_status}
                    </span>
                    {u.cash_collection_requested ? (
                      <span className="text-[11px] bg-[#C77D60] text-[#FAF7F0] px-2.5 py-0.5 rounded-full font-semibold">
                        Cash Requested
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-[#5F5A52]">
                    {u.email} · {u.phone || "No phone"} · Ref Code:{" "}
                    <strong className="font-mono text-[#344E41]">{u.referral_code || "—"}</strong>
                  </p>
                </div>

                {/* Live Commission Balance Summary */}
                <div className="flex flex-wrap gap-3 text-xs text-right">
                  <div className="bg-[#FAF7F0] rounded-xl px-3 py-1.5">
                    <span className="text-[#5F5A52] block">Pending</span>
                    <strong>{formatINR(u.pending_commission)}</strong>
                  </div>
                  <div className="bg-[#E6EFE8] rounded-xl px-3 py-1.5">
                    <span className="text-[#344E41] block">Available</span>
                    <strong className="text-[#344E41]">{formatINR(u.available_commission)}</strong>
                  </div>
                  <div className="bg-[#FAF7F0] rounded-xl px-3 py-1.5">
                    <span className="text-[#5F5A52] block">Collected</span>
                    <strong>{formatINR(u.cash_collected_total)}</strong>
                  </div>
                </div>
              </div>

              {/* Admin Actions: Approve / Reject / Custom Rate / Mark Collected */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#F3EDE3] text-xs">
                {u.approval_status === "pending" && (
                  <>
                    <button
                      type="button"
                      onClick={() => void act({ action: "approve", userId: u.id }, "Account approved!")}
                      className="bg-[#344E41] text-[#FAF7F0] px-3.5 py-1.5 rounded-full inline-flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve ID
                    </button>
                    <button
                      type="button"
                      onClick={() => void act({ action: "reject", userId: u.id }, "Account rejected.")}
                      className="bg-[#FDF3F1] text-[#8F2D22] border border-[#E8BDB7] px-3.5 py-1.5 rounded-full inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> Reject ID
                    </button>
                  </>
                )}

                {u.approval_status === "approved" && (
                  <button
                    type="button"
                    onClick={() =>
                      void act(
                        { action: "toggle_active", userId: u.id, isActive: !u.is_active },
                        u.is_active ? "Account disabled." : "Account activated."
                      )
                    }
                    className="border border-[#D8CEC0] px-3 py-1.5 rounded-full hover:bg-[#F3EDE3]"
                  >
                    {u.is_active ? "Disable" : "Activate"}
                  </button>
                )}

                {u.approval_status === "approved" && (
                  <button
                    type="button"
                    onClick={() =>
                      void act(
                        { action: "set_role", userId: u.id, role: u.role === "admin" ? "customer" : "admin" },
                        "Role updated."
                      )
                    }
                    className="border border-[#D8CEC0] px-3 py-1.5 rounded-full inline-flex items-center gap-1 hover:bg-[#F3EDE3]"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Make {u.role === "admin" ? "Customer" : "Admin"}
                  </button>
                )}

                {/* Per-Customer Custom Commission Rate Editor */}
                <div className="flex items-center gap-1.5 ml-auto">
                  <select
                    value={edit.type}
                    onChange={(e) =>
                      setRateEdits({ ...rateEdits, [u.id]: { ...edit, type: e.target.value } })
                    }
                    className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-lg px-2 py-1.5"
                  >
                    <option value="">Default %</option>
                    <option value="percent">%</option>
                    <option value="fixed">₹/item</option>
                  </select>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    placeholder="Rate"
                    value={edit.value}
                    onChange={(e) =>
                      setRateEdits({ ...rateEdits, [u.id]: { ...edit, value: e.target.value } })
                    }
                    className="w-16 bg-[#FAF7F0] border border-[#D8CEC0] rounded-lg px-2 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      void act(
                        {
                          action: "set_commission",
                          userId: u.id,
                          commissionType: edit.type || null,
                          commissionValue: edit.value !== "" ? Number(edit.value) : null,
                        },
                        `Commission rate updated for ${u.name}.`
                      )
                    }
                    className="bg-[#F3EDE3] text-[#344E41] font-medium px-3 py-1.5 rounded-lg hover:bg-[#E5DDD0]"
                  >
                    Save Rate
                  </button>
                </div>

                {u.available_commission > 0 && (
                  <button
                    type="button"
                    onClick={() => void markCollected(u.id, u.name)}
                    className="bg-[#344E41] text-[#FAF7F0] font-semibold px-4 py-1.5 rounded-full hover:bg-[#283D33]"
                  >
                    Mark Collected ({formatINR(u.available_commission)} → ₹0)
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
