"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Download, Check, X } from "lucide-react";
import { formatDate, formatDateTime, formatINR } from "@/lib/utils";
import { useApp } from "@/components/AppProvider";

interface AdminReferralPayload {
  overview: {
    totalReferralUsers: number;
    totalSuccessfulReferrals: number;
    pendingCommission: number;
    approvedCommission: number;
    paidCommission: number;
    reversedCommission: number;
  };
  settings: {
    is_enabled: number;
    default_commission_percent: number;
    default_commission_type: "percent" | "fixed";
    default_fixed_commission: number;
    min_order_value: number;
    attribution_window_days: number;
    holding_period_days: number;
    include_shipping_in_commission: number;
    include_tax_in_commission: number;
    allow_manual_code_entry: number;
    min_payout_amount: number;
    payout_terms: string;
  };
  commissions: Array<{
    id: string;
    order_number: string;
    referrer_name: string;
    referrer_email: string;
    referral_code: string;
    product_name: string;
    eligible_amount_snapshot: number;
    commission_amount: number;
    status: string;
    flag_reason: string;
    created_at: string;
  }>;
  referralUsers: Array<{
    id: string;
    name: string;
    email: string;
    referral_code: string;
    total_referrals: number;
    earned_total: number;
  }>;
  payouts: Array<{
    id: string;
    referrer_name: string;
    referrer_email: string;
    amount: number;
    payout_method: string;
    payout_destination_masked: string;
    payout_destination_admin_view: string;
    status: string;
    transaction_ref: string;
    requested_at: string;
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    entity_type: string;
    entity_id: string;
    details_json: string;
    created_at: string;
  }>;
}

export default function AdminReferralsPage() {
  const { showToast } = useApp();
  const [data, setData] = useState<AdminReferralPayload | null>(null);
  const [tab, setTab] = useState<"commissions" | "users" | "payouts" | "settings" | "audit">("commissions");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [settingsDraft, setSettingsDraft] = useState<AdminReferralPayload["settings"] | null>(null);
  const [txRefMap, setTxRefMap] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const qs = new URLSearchParams({ status: statusFilter, q: search });
    const res = await fetch(`/api/admin/referrals?${qs.toString()}`, { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as AdminReferralPayload;
      setData(json);
      setSettingsDraft((prev) => prev ?? json.settings);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateCommission = async (id: string, status: string, reason = "") => {
    const res = await fetch("/api/admin/referrals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_commission", id, status, reason }),
    });
    if (res.ok) {
      showToast(`Commission marked ${status}.`);
      await load();
    }
  };

  const processPayout = async (id: string, status: "approved" | "paid" | "rejected") => {
    const res = await fetch("/api/admin/referrals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "process_payout",
        id,
        status,
        transactionRef: txRefMap[id] || "",
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast(json.error || "Unable to update payout.", "error");
      return;
    }
    showToast(`Payout marked ${status}.`);
    await load();
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsDraft) return;
    const res = await fetch("/api/admin/referrals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_settings", settings: settingsDraft }),
    });
    if (res.ok) {
      showToast("Referral & commission settings saved and logged.");
      await load();
    }
  };

  if (!data) return <div className="py-12 text-sm text-[#5F5A52]">Loading referral console...</div>;

  return (
    <div className="space-y-8 max-w-6xl">
      <div className="flex flex-wrap justify-between items-end gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">Affiliate & Rewards Engine</p>
          <h1 className="font-serif text-4xl text-[#252525] mt-1">Referral & Commission Management</h1>
        </div>
        <a
          href="/api/admin/referrals?format=csv"
          className="bg-[#344E41] text-[#FAF7F0] px-5 py-2.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5"
        >
          <Download className="w-4 h-4" /> Export CSV Report
        </a>
      </div>

      {/* Overview KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
        {[
          { label: "Referral Users", val: String(data.overview.totalReferralUsers) },
          { label: "Successful Orders", val: String(data.overview.totalSuccessfulReferrals) },
          { label: "Pending", val: formatINR(data.overview.pendingCommission) },
          { label: "Approved", val: formatINR(data.overview.approvedCommission) },
          { label: "Paid", val: formatINR(data.overview.paidCommission) },
          { label: "Reversed", val: formatINR(data.overview.reversedCommission) },
        ].map((k) => (
          <div key={k.label} className="bg-white border border-[#E5DDD0] rounded-2xl p-4">
            <p className="text-[10px] uppercase tracking-wider text-[#5F5A52]">{k.label}</p>
            <p className="font-serif text-2xl font-semibold text-[#344E41] mt-1">{k.val}</p>
          </div>
        ))}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "commissions", label: "Commissions" },
          { id: "users", label: "Referral Users" },
          { id: "payouts", label: "Payout Requests" },
          { id: "settings", label: "Commission Settings" },
          { id: "audit", label: "Audit Logs" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2 rounded-full text-xs font-medium ${
              tab === t.id ? "bg-[#344E41] text-[#FAF7F0]" : "bg-[#F3EDE3] text-[#252525]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "commissions" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2.5">
            <input
              placeholder="Search referrer, email, code, order..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-white border border-[#D8CEC0] rounded-full px-4 py-2 text-sm flex-1 min-w-[220px]"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white border border-[#D8CEC0] rounded-full px-4 py-2 text-sm"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="under_review">Under Review (Flagged)</option>
              <option value="approved">Approved</option>
              <option value="paid">Paid</option>
              <option value="rejected">Rejected</option>
              <option value="reversed">Reversed</option>
            </select>
          </div>

          {data.commissions.length === 0 ? (
            <p className="bg-white border border-[#E5DDD0] rounded-2xl p-6 text-sm text-[#5F5A52]">
              No referral commissions recorded yet.
            </p>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-[#5F5A52]">
                    <th className="p-3.5">Order</th>
                    <th className="p-3.5">Referrer</th>
                    <th className="p-3.5">Product</th>
                    <th className="p-3.5">Amount</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EDE3] text-sm">
                  {data.commissions.map((c) => (
                    <tr key={c.id}>
                      <td className="p-3.5">
                        <span className="font-medium block">{c.order_number}</span>
                        <span className="text-[11px] text-[#5F5A52]">{formatDate(c.created_at)}</span>
                      </td>
                      <td className="p-3.5">
                        <span className="block">{c.referrer_name}</span>
                        <span className="text-[11px] text-[#5F5A52]">{c.referral_code}</span>
                      </td>
                      <td className="p-3.5 text-xs">
                        {c.product_name}
                        {c.flag_reason && (
                          <span className="block text-[#9B5125] font-medium mt-0.5">⚠ {c.flag_reason}</span>
                        )}
                      </td>
                      <td className="p-3.5 font-semibold text-[#344E41]">{formatINR(c.commission_amount)}</td>
                      <td className="p-3.5 text-xs capitalize">{c.status.replace("_", " ")}</td>
                      <td className="p-3.5">
                        <div className="flex gap-1.5">
                          {(c.status === "pending" || c.status === "under_review") && (
                            <>
                              <button type="button" onClick={() => void updateCommission(c.id, "approved", "Approved by admin.")} className="bg-[#344E41] text-[#FAF7F0] p-1.5 rounded-lg" title="Approve">
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button type="button" onClick={() => void updateCommission(c.id, "rejected", "Rejected during manual review.")} className="bg-[#FDF3F1] text-[#8F2D22] p-1.5 rounded-lg" title="Reject">
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "users" && (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-[#5F5A52]">
                <th className="p-3.5">Customer</th>
                <th className="p-3.5">Code</th>
                <th className="p-3.5">Pending</th>
                <th className="p-3.5">Available</th>
                <th className="p-3.5">Collected</th>
                <th className="p-3.5">Used on Order</th>
                <th className="p-3.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EDE3] text-sm">
              {data.referralUsers.map((u) => {
                const ru = u as typeof u & {
                  pending_commission?: number;
                  available_commission?: number;
                  cash_collected_total?: number;
                  order_credit_used?: number;
                  cash_collection_requested?: number;
                };
                const avail = Number(ru.available_commission || 0);
                return (
                  <tr key={u.id}>
                    <td className="p-3.5">
                      <span className="font-medium block">{u.name}</span>
                      <span className="text-xs text-[#5F5A52]">{u.email}</span>
                      {ru.cash_collection_requested ? (
                        <span className="inline-block ml-1.5 text-[10px] bg-[#C77D60] text-[#FAF7F0] px-2 py-0.5 rounded-full">
                          Cash Requested
                        </span>
                      ) : null}
                    </td>
                    <td className="p-3.5 font-mono text-xs text-[#344E41]">{u.referral_code}</td>
                    <td className="p-3.5 text-xs">{formatINR(Number(ru.pending_commission || 0))}</td>
                    <td className="p-3.5 font-semibold text-[#344E41]">{formatINR(avail)}</td>
                    <td className="p-3.5 text-xs">{formatINR(Number(ru.cash_collected_total || 0))}</td>
                    <td className="p-3.5 text-xs">{formatINR(Number(ru.order_credit_used || 0))}</td>
                    <td className="p-3.5">
                      {avail > 0 ? (
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch("/api/admin/referrals", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                action: "mark_customer_collected",
                                referrerUserId: u.id,
                                note: `Cash handed over to ${u.name} at shop counter.`,
                              }),
                            });
                            if (res.ok) {
                              showToast(`Marked ${formatINR(avail)} collected — ${u.name}'s balance is now ₹0!`);
                              await load();
                            }
                          }}
                          className="bg-[#344E41] text-[#FAF7F0] text-xs font-semibold px-3.5 py-1.5 rounded-full hover:bg-[#283D33] whitespace-nowrap"
                        >
                          Mark Collected (→ ₹0)
                        </button>
                      ) : (
                        <span className="text-xs text-[#5F5A52]">₹0 Due</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === "payouts" && (
        <div className="space-y-4">
          {data.payouts.length === 0 ? (
            <p className="bg-white border border-[#E5DDD0] rounded-2xl p-6 text-sm text-[#5F5A52]">
              No payout requests submitted yet.
            </p>
          ) : (
            data.payouts.map((p) => (
              <div key={p.id} className="bg-white border border-[#E5DDD0] rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <p className="font-serif text-2xl text-[#252525]">{formatINR(p.amount)} — {p.referrer_name}</p>
                    <p className="text-xs text-[#5F5A52]">
                      {p.payout_method.toUpperCase()} · {p.payout_destination_admin_view} ({p.referrer_email}) · {formatDate(p.requested_at)}
                    </p>
                  </div>
                  <span className="text-xs font-medium uppercase px-3 py-1 rounded-full bg-[#F3EDE3] h-fit">{p.status}</span>
                </div>
                {p.status !== "paid" && p.status !== "rejected" && (
                  <div className="flex flex-wrap gap-2">
                    <input
                      placeholder="Enter UPI/Bank Transaction Ref to mark Paid"
                      value={txRefMap[p.id] || ""}
                      onChange={(e) => setTxRefMap({ ...txRefMap, [p.id]: e.target.value })}
                      className="flex-1 bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2 text-xs min-w-[220px]"
                    />
                    <button type="button" onClick={() => void processPayout(p.id, "paid")} className="bg-[#344E41] text-[#FAF7F0] px-4 py-2 rounded-xl text-xs font-medium">
                      Record Paid
                    </button>
                    <button type="button" onClick={() => void processPayout(p.id, "rejected")} className="border border-[#E8BDB7] text-[#8F2D22] px-4 py-2 rounded-xl text-xs font-medium">
                      Reject
                    </button>
                  </div>
                )}
                {p.transaction_ref && <p className="text-xs text-[#344E41]">Transaction Ref: {p.transaction_ref}</p>}
              </div>
            ))
          )}
        </div>
      )}

      {tab === "settings" && settingsDraft && (
        <form onSubmit={saveSettings} className="bg-white border border-[#E5DDD0] rounded-3xl p-6 sm:p-8 space-y-4">
          <h2 className="font-serif text-2xl text-[#252525]">Referral & Commission Settings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div>
              <label className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">Default Commission Type</label>
              <select value={settingsDraft.default_commission_type} onChange={(e) => setSettingsDraft({ ...settingsDraft, default_commission_type: e.target.value as "percent" | "fixed" })} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5">
                <option value="percent">Percentage (%)</option>
                <option value="fixed">Fixed per Item (₹)</option>
              </select>
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">Default Commission (%)</label>
              <input type="number" step="0.5" min={0} max={80} value={settingsDraft.default_commission_percent} onChange={(e) => setSettingsDraft({ ...settingsDraft, default_commission_percent: Number(e.target.value) })} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">Default Fixed (₹)</label>
              <input type="number" min={0} value={settingsDraft.default_fixed_commission} onChange={(e) => setSettingsDraft({ ...settingsDraft, default_fixed_commission: Number(e.target.value) })} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">Min Order Value (₹)</label>
              <input type="number" min={0} value={settingsDraft.min_order_value} onChange={(e) => setSettingsDraft({ ...settingsDraft, min_order_value: Number(e.target.value) })} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">Attribution Window (days)</label>
              <input type="number" min={1} max={365} value={settingsDraft.attribution_window_days} onChange={(e) => setSettingsDraft({ ...settingsDraft, attribution_window_days: Number(e.target.value) })} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">Holding Period (days)</label>
              <input type="number" min={0} max={90} value={settingsDraft.holding_period_days} onChange={(e) => setSettingsDraft({ ...settingsDraft, holding_period_days: Number(e.target.value) })} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">Minimum Payout (₹)</label>
              <input type="number" min={0} value={settingsDraft.min_payout_amount} onChange={(e) => setSettingsDraft({ ...settingsDraft, min_payout_amount: Number(e.target.value) })} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5" />
            </div>
          </div>
          <div className="flex flex-wrap gap-5 text-xs pt-2">
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={Boolean(settingsDraft.is_enabled)} onChange={(e) => setSettingsDraft({ ...settingsDraft, is_enabled: e.target.checked ? 1 : 0 })} className="accent-[#344E41]" /> Program Enabled</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={Boolean(settingsDraft.allow_manual_code_entry)} onChange={(e) => setSettingsDraft({ ...settingsDraft, allow_manual_code_entry: e.target.checked ? 1 : 0 })} className="accent-[#344E41]" /> Allow Manual Checkout Code Entry</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={Boolean(settingsDraft.include_shipping_in_commission)} onChange={(e) => setSettingsDraft({ ...settingsDraft, include_shipping_in_commission: e.target.checked ? 1 : 0 })} className="accent-[#344E41]" /> Include Shipping in Commission</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={Boolean(settingsDraft.include_tax_in_commission)} onChange={(e) => setSettingsDraft({ ...settingsDraft, include_tax_in_commission: e.target.checked ? 1 : 0 })} className="accent-[#344E41]" /> Include Tax in Commission</label>
          </div>
          <div>
            <label className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">Payout Policy Copy</label>
            <textarea rows={2} value={settingsDraft.payout_terms} onChange={(e) => setSettingsDraft({ ...settingsDraft, payout_terms: e.target.value })} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5 text-sm" />
          </div>
          <button type="submit" className="bg-[#344E41] text-[#FAF7F0] px-7 py-2.5 rounded-full text-sm font-medium">
            Save Commission Settings
          </button>
        </form>
      )}

      {tab === "audit" && (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-[#5F5A52]">
                <th className="p-3.5">Time</th>
                <th className="p-3.5">Action</th>
                <th className="p-3.5">Entity</th>
                <th className="p-3.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EDE3] text-xs">
              {data.auditLogs.map((l) => (
                <tr key={l.id}>
                  <td className="p-3.5 whitespace-nowrap">{formatDateTime(l.created_at)}</td>
                  <td className="p-3.5 font-medium text-[#344E41]">{l.action}</td>
                  <td className="p-3.5">{l.entity_type}</td>
                  <td className="p-3.5 font-mono text-[11px] text-[#5F5A52] max-w-sm truncate">{l.details_json}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
