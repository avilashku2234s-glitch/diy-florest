"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Check, AlertCircle, X } from "lucide-react";

export interface ClientUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "customer" | "admin";
  referral_code: string;
}

export interface ClientCartSummary {
  cartId: string | null;
  items: Array<{
    id: string;
    productId: string;
    slug: string;
    sku: string;
    name: string;
    image: string;
    unitPrice: number;
    basePrice: number;
    variantDelta: number;
    quantity: number;
    lineSubtotal: number;
    selectedColor: string;
    selectedSize: string;
    personalizationNote: string;
    isMadeToOrder: boolean;
    leadTimeDays: number;
    stockQty: number;
    categoryId: string;
  }>;
  itemCount: number;
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  couponMessage: string | null;
  referralCode: string | null;
  shippingFee: number;
  freeShippingThreshold: number;
  taxAmount: number;
  taxRatePercent: number;
  totalAmount: number;
  maxLeadTimeDays: number;
}

interface ToastItem {
  id: number;
  message: string;
  type: "success" | "error";
}

interface AppContextValue {
  user: ClientUser | null;
  authLoading: boolean;
  cart: ClientCartSummary;
  cartLoading: boolean;
  wishlistIds: string[];
  referralBannerCode: string | null;
  refreshAuth: () => Promise<void>;
  refreshCart: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  addToCart: (input: {
    productId: string;
    quantity?: number;
    selectedColor?: string;
    selectedSize?: string;
    personalizationNote?: string;
  }) => Promise<boolean>;
  toggleWishlist: (productId: string) => Promise<void>;
  showToast: (message: string, type?: "success" | "error") => void;
}

const EMPTY_CART: ClientCartSummary = {
  cartId: null,
  items: [],
  itemCount: 0,
  subtotal: 0,
  discountAmount: 0,
  couponCode: null,
  couponMessage: null,
  referralCode: null,
  shippingFee: 0,
  freeShippingThreshold: 1499,
  taxAmount: 0,
  taxRatePercent: 0,
  totalAmount: 0,
  maxLeadTimeDays: 0,
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState<ClientCartSummary>(EMPTY_CART);
  const [cartLoading, setCartLoading] = useState(true);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [referralBannerCode, setReferralBannerCode] = useState<string | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = (await res.json()) as { user: ClientUser | null };
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      const data = (await res.json()) as ClientCartSummary;
      setCart(data);
    } catch {
      // ignore transient error
    } finally {
      setCartLoading(false);
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    try {
      const res = await fetch("/api/wishlist", { cache: "no-store" });
      const data = (await res.json()) as { productIds?: string[] };
      setWishlistIds(data.productIds ?? []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
    void refreshCart();
    void refreshWishlist();
  }, [refreshAuth, refreshCart, refreshWishlist]);

  // Capture ?ref=CODE from any landing URL and persist server-side attribution cookie
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref")?.trim();
    if (!ref) return;
    fetch("/api/referrals/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: ref }),
    })
      .then((r) => r.json())
      .then((data: { valid?: boolean; referralCode?: string }) => {
        if (data.valid && data.referralCode) {
          setReferralBannerCode(data.referralCode);
          showToast(`Referral code ${data.referralCode} applied for your visit.`);
        }
      })
      .catch(() => {});
  }, [showToast]);

  const addToCart = useCallback(
    async (input: {
      productId: string;
      quantity?: number;
      selectedColor?: string;
      selectedSize?: string;
      personalizationNote?: string;
    }) => {
      try {
        const res = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: input.productId,
            quantity: input.quantity ?? 1,
            selectedColor: input.selectedColor ?? "",
            selectedSize: input.selectedSize ?? "",
            personalizationNote: input.personalizationNote ?? "",
          }),
        });
        const data = (await res.json()) as ClientCartSummary & { error?: string };
        if (!res.ok) {
          showToast(data.error || "Could not add item to bag.", "error");
          return false;
        }
        setCart(data);
        showToast("Added to your bag.");
        return true;
      } catch {
        showToast("Network error — please try again.", "error");
        return false;
      }
    },
    [showToast]
  );

  const toggleWishlist = useCallback(
    async (productId: string) => {
      try {
        const res = await fetch("/api/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId }),
        });
        const data = (await res.json()) as {
          wishlisted?: boolean;
          productIds?: string[];
          error?: string;
          requiresAuth?: boolean;
        };
        if (!res.ok) {
          showToast(data.error || "Please sign in to save items.", "error");
          return;
        }
        setWishlistIds(data.productIds ?? []);
        showToast(data.wishlisted ? "Saved to wishlist." : "Removed from wishlist.");
      } catch {
        showToast("Unable to update wishlist.", "error");
      }
    },
    [showToast]
  );

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        cart,
        cartLoading,
        wishlistIds,
        referralBannerCode,
        refreshAuth,
        refreshCart,
        refreshWishlist,
        addToCart,
        toggleWishlist,
        showToast,
      }}
    >
      {children}
      {/* Accessible live toast notifications */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[90] flex flex-col gap-2 items-center pointer-events-none px-4 w-full max-w-md"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-full shadow-lg text-sm font-medium border animate-fade-up ${
              t.type === "error"
                ? "bg-[#FDF3F1] text-[#8F2D22] border-[#E8BDB7]"
                : "bg-[#344E41] text-[#FAF7F0] border-[#283D33]"
            }`}
          >
            {t.type === "error" ? (
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              aria-label="Dismiss notification"
              className="ml-1 opacity-75 hover:opacity-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
