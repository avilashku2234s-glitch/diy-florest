"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { Heart, ShoppingBag, Eye, X, Clock, Check } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { useApp } from "./AppProvider";

export interface ProductCardData {
  id: string;
  slug: string;
  name: string;
  category_name: string;
  category_slug: string;
  price: number;
  compare_at_price: number | null;
  short_description: string;
  is_made_to_order: number;
  lead_time_days: number;
  stock_qty: number;
  is_bestseller?: number;
  is_new_arrival?: number;
  images: Array<{ url: string; alt_text: string }>;
  variants?: Array<{
    variant_type: "color" | "size";
    label: string;
    value: string;
    color_hex: string | null;
    price_delta: number;
  }>;
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const { addToCart, toggleWishlist, wishlistIds } = useApp();
  const [adding, setAdding] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const isWished = wishlistIds.includes(product.id);
  const image = product.images[0]?.url || "/images/bouquet-rose-tulip.jpg";
  const imageAlt = product.images[0]?.alt_text || product.name;
  const hasRealDiscount =
    product.compare_at_price !== null && product.compare_at_price > product.price;
  const outOfStock = !product.is_made_to_order && product.stock_qty <= 0;

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) return;
    setAdding(true);
    const firstColor = product.variants?.find((v) => v.variant_type === "color")?.label || "";
    const firstSize = product.variants?.find((v) => v.variant_type === "size")?.label || "";
    await addToCart({
      productId: product.id,
      quantity: 1,
      selectedColor: firstColor,
      selectedSize: firstSize,
    });
    setAdding(false);
  };

  return (
    <>
      <article className="group flex flex-col bg-[#FAF7F0] rounded-2xl overflow-hidden transition-all duration-300">
        <div className="relative aspect-[3/4] bg-[#F3EDE3] rounded-2xl overflow-hidden">
          <Link href={`/product/${product.slug}`} className="block w-full h-full">
            <img
              src={image}
              alt={imageAlt}
              loading="lazy"
              className="w-full h-full object-cover img-hover-zoom"
            />
          </Link>

          {/* Subtle status badge */}
          <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
            {product.is_made_to_order ? (
              <span className="bg-[#FAF7F0]/92 backdrop-blur-sm text-[#344E41] text-[10px] font-medium uppercase tracking-[0.12em] px-2.5 py-1 rounded-full border border-[#E5DDD0]">
                Made to Order
              </span>
            ) : outOfStock ? (
              <span className="bg-[#252525]/85 text-[#FAF7F0] text-[10px] font-medium uppercase tracking-[0.12em] px-2.5 py-1 rounded-full">
                Sold Out
              </span>
            ) : product.is_new_arrival ? (
              <span className="bg-[#D8A7A7]/90 text-[#252525] text-[10px] font-medium uppercase tracking-[0.12em] px-2.5 py-1 rounded-full">
                New
              </span>
            ) : null}
          </div>

          {/* Wishlist & Quick View icon actions */}
          <div className="absolute top-3 right-3 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => void toggleWishlist(product.id)}
              aria-label={isWished ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
              aria-pressed={isWished}
              className="w-9 h-9 rounded-full bg-[#FAF7F0]/92 backdrop-blur-sm border border-[#E5DDD0]/80 inline-flex items-center justify-center text-[#252525] hover:text-[#C77D60] transition-colors shadow-sm"
            >
              <Heart
                className="w-4 h-4"
                fill={isWished ? "#C77D60" : "none"}
                stroke={isWished ? "#C77D60" : "currentColor"}
                strokeWidth={1.6}
              />
            </button>
            <button
              type="button"
              onClick={() => dialogRef.current?.showModal()}
              aria-label={`Quick view ${product.name}`}
              className="w-9 h-9 rounded-full bg-[#FAF7F0]/92 backdrop-blur-sm border border-[#E5DDD0]/80 hidden sm:inline-flex items-center justify-center text-[#252525] hover:text-[#344E41] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity shadow-sm"
            >
              <Eye className="w-4 h-4" strokeWidth={1.6} />
            </button>
          </div>

          {/* Slide-up Add to Bag bar */}
          <div className="absolute inset-x-3 bottom-3 sm:opacity-0 sm:translate-y-2 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 focus-within:opacity-100 focus-within:translate-y-0 transition-all duration-300">
            <button
              type="button"
              disabled={outOfStock || adding}
              onClick={handleQuickAdd}
              className="w-full bg-[#344E41]/95 hover:bg-[#283D33] disabled:bg-[#5F5A52]/70 text-[#FAF7F0] text-xs font-medium tracking-[0.06em] uppercase py-2.5 px-4 rounded-full inline-flex items-center justify-center gap-2 backdrop-blur-sm shadow-md min-h-[40px]"
            >
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
              {outOfStock ? "Sold Out" : adding ? "Adding..." : "Add to Bag"}
            </button>
          </div>
        </div>

        <div className="pt-3.5 pb-1 px-0.5 flex flex-col flex-1">
          <Link
            href={`/category/${product.category_slug}`}
            className="text-[11px] uppercase tracking-[0.14em] text-[#5F5A52] hover:text-[#344E41] mb-1"
          >
            {product.category_name}
          </Link>
          <Link
            href={`/product/${product.slug}`}
            className="font-serif text-[20px] leading-snug text-[#252525] hover:text-[#344E41] transition-colors line-clamp-2"
          >
            {product.name}
          </Link>
          <div className="mt-auto pt-2 flex items-baseline gap-2">
            <span className="text-sm font-semibold text-[#252525]">
              {formatINR(product.price)}
            </span>
            {hasRealDiscount && (
              <span className="text-xs text-[#5F5A52] line-through">
                {formatINR(product.compare_at_price!)}
              </span>
            )}
          </div>
        </div>
      </article>

      {/* Native accessible Quick View <dialog> */}
      <dialog
        ref={dialogRef}
        aria-labelledby={`qv-title-${product.id}`}
        {...({ closedby: "any" } as Record<string, string>)}
        className="florest-dialog"
      >
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="aspect-[3/4] md:aspect-auto bg-[#F3EDE3] overflow-hidden">
            <img
              src={image}
              alt={imageAlt}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 sm:p-8 flex flex-col justify-between gap-5 relative">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close quick view"
              className="absolute top-4 right-4 p-2 rounded-full text-[#5F5A52] hover:bg-[#F3EDE3] hover:text-[#252525] min-w-[40px] min-h-[40px] inline-flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-3 pr-8">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#5F5A52]">
                {product.category_name}
              </p>
              <h2
                id={`qv-title-${product.id}`}
                className="font-serif text-3xl text-[#252525] leading-tight"
              >
                {product.name}
              </h2>
              <p className="text-lg font-semibold text-[#344E41]">
                {formatINR(product.price)}
              </p>
              <p className="text-sm text-[#5F5A52] leading-relaxed">
                {product.short_description}
              </p>
              <div className="pt-2 flex flex-wrap gap-2 text-xs text-[#344E41]">
                <span className="inline-flex items-center gap-1.5 bg-[#F3EDE3] px-3 py-1.5 rounded-full">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {product.is_made_to_order
                    ? `Crafted in ${product.lead_time_days} days`
                    : "Ready to ship"}
                </span>
                <span className="inline-flex items-center gap-1.5 bg-[#F3EDE3] px-3 py-1.5 rounded-full">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  Handmade in India
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-4 border-t border-[#E5DDD0]">
              <button
                type="button"
                disabled={outOfStock || adding}
                onClick={async (e) => {
                  await handleQuickAdd(e);
                  dialogRef.current?.close();
                }}
                className="w-full bg-[#344E41] text-[#FAF7F0] py-3 rounded-full text-sm font-medium hover:bg-[#283D33] transition-colors min-h-[46px]"
              >
                {outOfStock ? "Sold Out" : adding ? "Adding..." : "Add to Bag"}
              </button>
              <Link
                href={`/product/${product.slug}`}
                onClick={() => dialogRef.current?.close()}
                className="w-full text-center border border-[#344E41] text-[#344E41] py-3 rounded-full text-sm font-medium hover:bg-[#F3EDE3] transition-colors min-h-[46px] inline-flex items-center justify-center"
              >
                View Full Details & Custom Options
              </Link>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
