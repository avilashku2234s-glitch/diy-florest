"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Package,
  Gift,
  MapPin,
  User as UserIcon,
  LogOut,
  Trash2,
  ShieldCheck,
  Heart,
} from "lucide-react";
import { formatDate, formatINR, INDIAN_STATES } from "@/lib/utils";
import { useApp } from "@/components/AppProvider";
import { ReferAndEarnTab } from "@/components/ReferAndEarnTab";

function AccountInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const { user, authLoading, refreshAuth, refreshCart, refreshWishlist, showToast } = useApp();
  const [tab, setTab] = useState<"orders" | "referrals" | "addresses" | "profile">(
    (sp.get("tab") as "orders" | "referrals" | "addresses" | "profile") || "orders"
  );

  const [orders, setOrders] = useState<Array<{
    id: string;
    order_number: string;
    order_status: string;
    payment_status: string;
    payment_method: string;
    total_amount: number;
    tracking_number: string;
    created_at: string;
  }>>([]);
  const [addresses, setAddresses] = useState<Array<{
    id: string;
    label: string;
    full_name: string;
    phone: string;
    house_flat: string;
    street: string;
    city: string;
    state: string;
    pincode: string;
  }>>([]);
  const [newAddr, setNewAddr] = useState({
    label: "Home",
    fullName: "",
    phone: "",
    houseFlat: "",
    street: "",
    landmark: "",
    city: "",
    state: "Maharashtra",
    pincode: "",
  });
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");

  const loadOrders = useCallback(async () => {
    const res = await fetch("/api/orders", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { orders: typeof orders };
      setOrders(data.orders);
    }
  }, []);

  const loadAddresses = useCallback(async () => {
    const res = await fetch("/api/addresses", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { addresses: typeof addresses };
      setAddresses(data.addresses);
    }
  }, []);

  useEffect(() => {
    if (user) {
      setProfileName(user.name);
      setProfilePhone(user.phone);
      void loadOrders();
      void loadAddresses();
    }
  }, [user, loadOrders, loadAddresses]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await Promise.all([refreshAuth(), refreshCart(), refreshWishlist()]);
    showToast("Signed out safely.");
    router.push("/");
  };

  const addAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newAddr),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast(data.error || "Check address details.", "error");
      return;
    }
    showToast("Address saved.");
    setNewAddr({ ...newAddr, houseFlat: "", street: "", landmark: "", city: "", pincode: "" });
    await loadAddresses();
  };

  const deleteAddress = async (id: string) => {
    await fetch(`/api/addresses?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await loadAddresses();
  };

  const updateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: profileName, phone: profilePhone }),
    });
    if (res.ok) {
      await refreshAuth();
      showToast("Profile updated.");
    } else {
      showToast("Unable to save profile.", "error");
    }
  };

  if (authLoading) {
    return <div className="max-w-5xl mx-auto px-4 py-20 text-center text-[#5F5A52]">Loading account...</div>;
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
        <h1 className="font-serif text-4xl text-[#252525]">My Account</h1>
        <p className="text-sm sm:text-base text-[#5F5A52]">
          Sign in to track your handmade orders, manage addresses, view your wishlist,
          and access your personal Refer & Earn rewards code.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/account/login" className="bg-[#344E41] text-[#FAF7F0] px-8 py-3 rounded-full text-sm font-medium min-h-[46px] inline-flex items-center">
            Sign In
          </Link>
          <Link href="/account/register" className="border border-[#344E41] text-[#344E41] px-8 py-3 rounded-full text-sm font-medium min-h-[46px] inline-flex items-center">
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DDD0] pb-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">
            Welcome back
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#252525] mt-1">
            {user.name}
          </h1>
          <p className="text-sm text-[#5F5A52] mt-1">{user.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user.role === "admin" && (
            <Link
              href="/admin"
              className="bg-[#344E41] text-[#FAF7F0] px-5 py-2.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 min-h-[40px]"
            >
              <ShieldCheck className="w-4 h-4" />
              Admin Dashboard
            </Link>
          )}
          <Link
            href="/wishlist"
            className="border border-[#D8CEC0] text-[#252525] hover:bg-[#F3EDE3] px-5 py-2.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 min-h-[40px]"
          >
            <Heart className="w-3.5 h-3.5" />
            Wishlist
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="border border-[#D8CEC0] text-[#5F5A52] hover:text-[#9A3327] px-5 py-2.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 min-h-[40px]"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "orders", label: "My Orders", icon: Package },
          { id: "referrals", label: "Refer & Earn", icon: Gift },
          { id: "addresses", label: "Saved Addresses", icon: MapPin },
          { id: "profile", label: "Profile Settings", icon: UserIcon },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-colors min-h-[44px] ${
              tab === item.id
                ? "bg-[#344E41] text-[#FAF7F0]"
                : "bg-[#F3EDE3] text-[#252525] hover:bg-[#E5DDD0]"
            }`}
          >
            <item.icon className="w-4 h-4" aria-hidden="true" />
            {item.label}
          </button>
        ))}
      </div>

      {tab === "orders" && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white border border-[#E5DDD0] rounded-3xl p-10 text-center space-y-3">
              <p className="font-serif text-2xl text-[#252525]">No orders yet</p>
              <p className="text-sm text-[#5F5A52]">Your handmade bouquets and gift orders will appear here.</p>
              <Link href="/shop" className="inline-block bg-[#344E41] text-[#FAF7F0] px-7 py-2.5 rounded-full text-sm font-medium">
                Start Shopping
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((o) => (
                <article
                  key={o.id}
                  className="bg-white border border-[#E5DDD0] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-serif text-2xl text-[#252525]">{o.order_number}</h2>
                      <span className="text-[11px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#F3EDE3] text-[#344E41] font-medium">
                        {o.order_status.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="text-xs text-[#5F5A52]">
                      Placed {formatDate(o.created_at)} · Payment: {o.payment_method.toUpperCase()} ({o.payment_status.replace(/_/g, " ")})
                      {o.tracking_number ? ` · Tracking: ${o.tracking_number}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-semibold text-[#344E41]">{formatINR(o.total_amount)}</span>
                    <Link
                      href={`/order-success?order=${encodeURIComponent(o.order_number)}`}
                      className="border border-[#344E41] text-[#344E41] px-4 py-2 rounded-full text-xs font-medium hover:bg-[#F3EDE3]"
                    >
                      {o.order_status === "completed" ? "View Invoice" : "Pickup Status"}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "referrals" && <ReferAndEarnTab />}

      {tab === "addresses" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 space-y-3">
            <h2 className="font-serif text-2xl">Saved Addresses</h2>
            {addresses.length === 0 ? (
              <p className="bg-white border border-[#E5DDD0] rounded-2xl p-6 text-sm text-[#5F5A52]">
                No saved addresses yet.
              </p>
            ) : (
              addresses.map((a) => (
                <div key={a.id} className="bg-white border border-[#E5DDD0] rounded-2xl p-5 flex justify-between gap-3">
                  <div className="text-sm space-y-1">
                    <p className="font-medium text-[#252525]">
                      {a.label} · {a.full_name}
                    </p>
                    <p className="text-[#5F5A52]">
                      {a.house_flat}, {a.street}, {a.city}, {a.state} — {a.pincode}
                    </p>
                    <p className="text-xs text-[#5F5A52]">Mobile: {a.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteAddress(a.id)}
                    aria-label="Delete address"
                    className="text-[#5F5A52] hover:text-[#9A3327] p-2 h-fit"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={addAddress} className="lg:col-span-6 bg-white border border-[#E5DDD0] rounded-3xl p-6 space-y-3.5">
            <h2 className="font-serif text-2xl">Add New Address</h2>
            <div className="grid grid-cols-2 gap-3">
              <input required placeholder="Label (Home/Work)" value={newAddr.label} onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5 text-sm" />
              <input required placeholder="Full Name" value={newAddr.fullName} onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5 text-sm" />
              <input required placeholder="10-digit Mobile" pattern="[6-9][0-9]{9}" value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value.replace(/\D/g, "") })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5 text-sm" />
              <input required placeholder="PIN Code" pattern="[1-9][0-9]{5}" maxLength={6} value={newAddr.pincode} onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value.replace(/\D/g, "") })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5 text-sm" />
              <input required placeholder="House / Flat No." value={newAddr.houseFlat} onChange={(e) => setNewAddr({ ...newAddr, houseFlat: e.target.value })} className="col-span-2 bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5 text-sm" />
              <input required placeholder="Street / Locality" value={newAddr.street} onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })} className="col-span-2 bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5 text-sm" />
              <input required placeholder="City" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5 text-sm" />
              <select value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} className="bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5 text-sm">
                {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <button type="submit" className="w-full bg-[#344E41] text-[#FAF7F0] py-3 rounded-full text-sm font-medium">
              Save Address
            </button>
          </form>
        </div>
      )}

      {tab === "profile" && (
        <form onSubmit={updateProfile} className="max-w-lg bg-white border border-[#E5DDD0] rounded-3xl p-7 space-y-4">
          <h2 className="font-serif text-2xl">Profile Settings</h2>
          <div>
            <label htmlFor="pf-name" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">Full Name</label>
            <input id="pf-name" required value={profileName} onChange={(e) => setProfileName(e.target.value)} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]" />
          </div>
          <div>
            <label htmlFor="pf-email" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">Email (Permanent)</label>
            <input id="pf-email" readOnly value={user.email} className="w-full bg-[#F3EDE3] border border-[#E5DDD0] rounded-xl px-4 py-3 text-sm text-[#5F5A52]" />
          </div>
          <div>
            <label htmlFor="pf-phone" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">Mobile Number</label>
            <input id="pf-phone" value={profilePhone} onChange={(e) => setProfilePhone(e.target.value)} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]" />
          </div>
          <button type="submit" className="bg-[#344E41] text-[#FAF7F0] px-7 py-3 rounded-full text-sm font-medium">
            Save Changes
          </button>
        </form>
      )}
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-[#5F5A52]">Loading account...</div>}>
      <AccountInner />
    </Suspense>
  );
}
