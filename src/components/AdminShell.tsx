"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Gift,
  Settings,
  Users,
  ExternalLink,
  LogOut,
} from "lucide-react";
import { BrandLogo } from "./Logo";
import { useApp } from "./AppProvider";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Pickup Orders & Invoices", icon: ShoppingBag },
  { href: "/admin/users", label: "Users & Approvals", icon: Users },
  { href: "/admin/referrals", label: "Commissions & Payouts", icon: Gift },
  { href: "/admin/products", label: "Products & Categories", icon: Package },
  { href: "/admin/operations", label: "Shop Location & Settings", icon: Settings },
];

export function AdminShell({
  adminName,
  children,
}: {
  adminName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { refreshAuth, showToast } = useApp();

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshAuth();
    showToast("Signed out of Admin.");
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-[#FAF7F0] flex flex-col lg:flex-row">
      <aside className="lg:w-64 bg-[#344E41] text-[#FAF7F0] flex flex-col shrink-0">
        <div className="p-5 border-b border-[#FAF7F0]/15 flex items-center justify-between lg:block">
          <Link href="/admin" className="block">
            <BrandLogo variant="light" />
          </Link>
          <p className="hidden lg:block text-[11px] uppercase tracking-[0.18em] text-[#D8A7A7] mt-3">
            Admin Console
          </p>
        </div>

        <nav className="flex lg:flex-col gap-1 p-3 overflow-x-auto lg:overflow-visible flex-1">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm whitespace-nowrap transition-colors ${
                  active
                    ? "bg-[#FAF7F0] text-[#344E41] font-medium"
                    : "text-[#FAF7F0]/80 hover:bg-[#FAF7F0]/10 hover:text-[#FAF7F0]"
                }`}
              >
                <item.icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#FAF7F0]/15 hidden lg:block space-y-2.5 text-xs">
          <p className="text-[#FAF7F0]/70 truncate">Signed in as {adminName}</p>
          <Link
            href="/"
            className="flex items-center gap-2 text-[#FAF7F0]/85 hover:text-[#FAF7F0] py-1"
          >
            <ExternalLink className="w-3.5 h-3.5" /> View Storefront
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="flex items-center gap-2 text-[#D8A7A7] hover:text-[#FAF7F0] py-1"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10">{children}</div>
    </div>
  );
}
