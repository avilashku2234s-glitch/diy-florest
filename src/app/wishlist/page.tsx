"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Heart, Trash2, ShoppingBag } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { useApp } from "@/components/AppProvider";

interface WishlistItem {
  id: string;
  slug: string;
  name: string;
  price: number;
  category_name: string;
  image: string;
  is_made_to_order: number;
}

export default function WishlistPage() {
  const { user, authLoading, addToCart, toggleWishlist } = useApp();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/wishlist", { cache: "no-store" });
      const data = (await res.json()) as { items: WishlistItem[] };
      setItems(data.items ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, user]);

  if (!authLoading && !user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <Heart className="w-10 h-10 text-[#C77D60] mx-auto" strokeWidth={1.5} />
        <h1 className="font-serif text-4xl text-[#252525]">Your Wishlist</h1>
        <p className="text-sm text-[#5F5A52]">
          Sign in to save your favorite handmade bouquets and revisit them anytime.
        </p>
        <Link href="/account/login" className="inline-block bg-[#344E41] text-[#FAF7F0] px-8 py-3 rounded-full text-sm font-medium">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div>
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">Saved Pieces</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#252525] mt-1">Wishlist</h1>
      </div>

      {loading ? (
        <p className="text-sm text-[#5F5A52]">Loading wishlist...</p>
      ) : items.length === 0 ? (
        <div className="bg-[#F3EDE3]/60 border border-[#E5DDD0] rounded-3xl p-12 text-center space-y-3">
          <p className="font-serif text-3xl text-[#252525]">No saved pieces yet</p>
          <p className="text-sm text-[#5F5A52]">Tap the heart icon on any product to save it here.</p>
          <Link href="/shop" className="inline-block bg-[#344E41] text-[#FAF7F0] px-7 py-3 rounded-full text-sm font-medium mt-2">
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {items.map((it) => (
            <article key={it.id} className="bg-white border border-[#E5DDD0] rounded-2xl overflow-hidden flex flex-col">
              <Link href={`/product/${it.slug}`} className="aspect-[3/4] bg-[#F3EDE3] overflow-hidden block">
                <img src={it.image || "/images/bouquet-rose-tulip.jpg"} alt={it.name} className="w-full h-full object-cover" />
              </Link>
              <div className="p-4 flex flex-col flex-1 gap-2">
                <span className="text-[10px] uppercase tracking-wider text-[#5F5A52]">{it.category_name}</span>
                <Link href={`/product/${it.slug}`} className="font-serif text-xl text-[#252525] hover:text-[#344E41] leading-snug">
                  {it.name}
                </Link>
                <span className="text-sm font-semibold text-[#344E41]">{formatINR(it.price)}</span>
                <div className="mt-auto pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => void addToCart({ productId: it.id, quantity: 1 })}
                    className="flex-1 bg-[#344E41] text-[#FAF7F0] py-2 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" /> Add
                  </button>
                  <button
                    type="button"
                    aria-label="Remove from wishlist"
                    onClick={async () => {
                      await toggleWishlist(it.id);
                      await load();
                    }}
                    className="p-2 border border-[#E5DDD0] rounded-full text-[#5F5A52] hover:text-[#9A3327]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
