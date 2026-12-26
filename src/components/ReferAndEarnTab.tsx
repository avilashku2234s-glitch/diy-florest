"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Copy, Check, Share2, MessageCircle, Wallet, Gift, ShoppingBag, Store } from "lucide-react";
import { formatDate, formatINR } from "@/lib/utils";
import { useApp } from "./AppProvider";

interface ReferralDashboardData {
  referralCode: string;
  referralLink: string;
  programEnabled: boolean;
  myRateLabel: string;
  payoutTerms: string;
  summary: {
    totalReferrals: number;
    successfulReferrals: number;
    pendingCommission: number;
    approvedCommission: number;
    availableForPayout: number;
    cashCollectedTotal: number;
    usedOnOrdersTotal: number;
    paidCommission: number;
    reversedCommission: number;
    cashCollectionRequested: boolean;
  };
  referrals: Array<{
    id: string;
    attributed_at: string;
    source: string;
    customer_masked: string;
  }>;
  commissions: Array<{
    id: string;
    created_at: string;
    order_number: string;
    referred_customer_label: string;
    product_name: string;
    eligible_amount_snapshot: number;
    commission_type_snapshot: string;
    commission_rate_snapshot: number;
    commission_amount: number;
    status: string;
    settlement_type: string;
    status_reason: string;
  }>;
}

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-[#F3EDE3] text-[#5F5A52]",
  under_review: "bg-[#FCEEE4] text-[#9B5125]",
  approved: "bg-[#E6EFE8] text-[#344E41] font-semibold",
  paid: "bg-[#344E41] text-[#FAF7F0]",
  rejected: "bg-[#FDF3F1] text-[#8F2D22]",
  reversed: "bg-[#FDF3F1] text-[#8F2D22]",
};

export function ReferAndEarnTab() {
  const { showToast } = useApp();
  const [data, setData] = useState<ReferralDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const [requesting, setRequesting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/referrals/me", { cache: "no-store" });
      if (res.ok) setData((await res.json()) as ReferralDashboardData);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const copyText = async (text: string, which: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      showToast(which === "code" ? "Referral code copied!" : "Referral link copied!");
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      showToast("Copy failed — please copy manually.", "error");
    }
  };

  const handleNativeShare = async () => {
    if (!data) return;
    const shareText = `Visit DIY Florest for handmade pipe cleaner flowers! Use my referral code ${data.referralCode}: ${data.referralLink}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "DIY Florest Referral", text: shareText, url: data.referralLink });
        return;
      } catch {
        // cancelled
      }
    }
    await copyText(shareText, "link");
  };

  const requestCounterCash = async () => {
    setRequesting(true);
    try {
      const res = await fetch("/api/referrals/me", { method: "POST" });
      const json = (await res.json()) as { error?: string; amount?: number };
      if (!res.ok) {
        showToast(json.error || "Unable to submit cash collection request.", "error");
      } else {
        showToast(`Cash collection requested for ${formatINR(json.amount || 0)}. Visit the shop counter!`);
        await loadData();
      }
    } finally {
      setRequesting(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-[#5F5A52]">Loading your referral rewards...</div>;
  }
  if (!data) {
    return <div className="py-12 text-center text-sm text-[#9A3327]">Could not load referral data.</div>;
  }

  const waShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Handmade pipe cleaner flowers at DIY Florest! Use my referral code ${data.referralCode} when ordering: ${data.referralLink}`
  )}`;

  return (
    <div className="space-y-8">
      {/* Premium Referral Hero Card */}
      <div className="rounded-3xl bg-[#344E41] text-[#FAF7F0] p-7 sm:p-9 space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#D8A7A7] inline-flex items-center gap-1.5">
              <Gift className="w-3.5 h-3.5" aria-hidden="true" />
              Refer & Earn · My Rate: {data.myRateLabel}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl leading-tight">
              Share handmade gifts & earn rewards!
            </h2>
            <p className="text-sm text-[#FAF7F0]/80 leading-relaxed">
              When a friend uses your referral code and picks up their order at the shop,
              your commission immediately unlocks in your wallet below.
            </p>
          </div>
          <div className="bg-[#FAF7F0]/10 border border-[#FAF7F0]/25 rounded-2xl p-4 text-center shrink-0 min-w-[200px]">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#FAF7F0]/70">
              My Referral Code
            </p>
            <p className="font-serif text-3xl tracking-[0.12em] font-semibold mt-1">
              {data.referralCode}
            </p>
            <button
              type="button"
              onClick={() => void copyText(data.referralCode, "code")}
              className="mt-3 w-full bg-[#FAF7F0] text-[#344E41] py-2 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#F3EDE3]"
            >
              {copied === "code" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied === "code" ? "Copied!" : "Copy Code"}
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-4 border-t border-[#FAF7F0]/15">
          <input
            readOnly
            aria-label="Referral link"
            value={data.referralLink}
            className="flex-1 bg-[#FAF7F0]/10 border border-[#FAF7F0]/25 rounded-full px-4 py-2.5 text-sm text-[#FAF7F0] focus:outline-none min-h-[44px]"
          />
          <button type="button" onClick={() => void copyText(data.referralLink, "link")} className="bg-[#FAF7F0] text-[#344E41] px-5 py-2.5 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 min-h-[44px]">
            {copied === "link" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} Copy Link
          </button>
          <a href={waShareUrl} target="_blank" rel="noopener noreferrer" className="bg-[#A3B18A] text-[#252525] px-5 py-2.5 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 min-h-[44px]">
            <MessageCircle className="w-4 h-4" /> WhatsApp
          </a>
          <button type="button" onClick={() => void handleNativeShare()} className="border border-[#FAF7F0]/35 text-[#FAF7F0] px-5 py-2.5 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 min-h-[44px]">
            <Share2 className="w-4 h-4" /> Share
          </button>
        </div>
      </div>

      {/* Live Wallet Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#E6EFE8] border border-[#A3B18A] rounded-2xl p-5 space-y-1">
          <p className="text-[11px] uppercase tracking-wider text-[#344E41] font-semibold">
            Available Balance
          </p>
          <p className="font-serif text-3xl font-semibold text-[#344E41]">
            {formatINR(data.summary.availableForPayout)}
          </p>
        </div>
        <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5 space-y-1">
          <p className="text-[11px] uppercase tracking-wider text-[#5F5A52]">
            Pending Pickup
          </p>
          <p className="font-serif text-3xl font-semibold text-[#252525]">
            {formatINR(data.summary.pendingCommission)}
          </p>
        </div>
        <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5 space-y-1">
          <p className="text-[11px] uppercase tracking-wider text-[#5F5A52]">
            Used on Orders
          </p>
          <p className="font-serif text-3xl font-semibold text-[#252525]">
            {formatINR(data.summary.usedOnOrdersTotal)}
          </p>
        </div>
        <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5 space-y-1">
          <p className="text-[11px] uppercase tracking-wider text-[#5F5A52]">
            Cash Collected
          </p>
          <p className="font-serif text-3xl font-semibold text-[#252525]">
            {formatINR(data.summary.cashCollectedTotal)}
          </p>
        </div>
      </div>

      {/* Dual Redemption Options */}
      <div className="bg-[#F3EDE3]/80 border border-[#E5DDD0] rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#252525]">
            <Wallet className="w-5 h-5 text-[#344E41]" aria-hidden="true" />
            <h3 className="font-serif text-2xl">How Would You Like to Use Your Commission?</h3>
          </div>
          <span className="text-sm font-semibold text-[#344E41]">
            Balance: {formatINR(data.summary.availableForPayout)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Option 1: Buy new product */}
          <div className="bg-[#FAF7F0] border border-[#E5DDD0] rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-[#252525]">
                <ShoppingBag className="w-4 h-4 text-[#344E41]" /> Option 1: Buy a New Product
              </p>
              <p className="text-xs text-[#5F5A52] leading-relaxed">
                Add any handmade bouquet or gift to your bag and tick{" "}
                <strong>&ldquo;Use Referral Commission&rdquo;</strong> at checkout to reduce your shop pickup bill automatically.
              </p>
            </div>
            <Link
              href="/shop"
              className="w-full text-center bg-[#344E41] text-[#FAF7F0] py-2.5 rounded-full text-xs font-medium hover:bg-[#283D33]"
            >
              Shop & Apply Commission
            </Link>
          </div>

          {/* Option 2: Collect cash from shop counter */}
          <div className="bg-[#FAF7F0] border border-[#E5DDD0] rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-[#252525]">
                <Store className="w-4 h-4 text-[#344E41]" /> Option 2: Collect Cash at Shop
              </p>
              <p className="text-xs text-[#5F5A52] leading-relaxed">
                Notify the DIY Florest admin and collect{" "}
                <strong>{formatINR(data.summary.availableForPayout)}</strong> cash directly from our shop counter. Once admin marks it Collected, your balance resets to ₹0.
              </p>
            </div>
            <button
              type="button"
              disabled={
                requesting ||
                data.summary.availableForPayout <= 0 ||
                data.summary.cashCollectionRequested
              }
              onClick={() => void requestCounterCash()}
              className="w-full border border-[#344E41] text-[#344E41] hover:bg-[#344E41] hover:text-[#FAF7F0] disabled:opacity-50 py-2.5 rounded-full text-xs font-medium transition-colors"
            >
              {data.summary.cashCollectionRequested
                ? "Cash Collection Requested — Visit Shop"
                : requesting
                ? "Requesting..."
                : `Collect ${formatINR(data.summary.availableForPayout)} Cash at Shop`}
            </button>
          </div>
        </div>
        <p className="text-xs text-[#5F5A52]">{data.payoutTerms}</p>
      </div>

      {/* Commission History Table */}
      <div className="space-y-3">
        <h3 className="font-serif text-2xl text-[#252525]">Commission History</h3>
        {data.commissions.length === 0 ? (
          <div className="bg-white border border-[#E5DDD0] rounded-2xl p-6 text-sm text-[#5F5A52]">
            No referral commissions yet. Share your code — when friends pick up orders at our shop, rewards appear right here!
          </div>
        ) : (
          <div tabIndex={0} role="region" aria-label="Commission history table" className="table-wrapper">
            <table>
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-[#5F5A52]">
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5">Order</th>
                  <th className="p-3.5">Product</th>
                  <th className="p-3.5">Commission</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EDE3] text-sm">
                {data.commissions.map((c) => (
                  <tr key={c.id}>
                    <td className="p-3.5 whitespace-nowrap">{formatDate(c.created_at)}</td>
                    <td className="p-3.5 font-medium whitespace-nowrap">{c.order_number}</td>
                    <td className="p-3.5">{c.product_name}</td>
                    <td className="p-3.5 font-semibold text-[#344E41] whitespace-nowrap">
                      {formatINR(c.commission_amount)}
                    </td>
                    <td className="p-3.5">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-[11px] capitalize ${STATUS_BADGE[c.status] || "bg-[#F3EDE3]"}`}>
                        {c.status === "paid"
                          ? c.settlement_type === "order_credit"
                            ? "Used on Order"
                            : "Cash Collected"
                          : c.status === "approved"
                          ? "Available"
                          : c.status.replace("_", " ")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
