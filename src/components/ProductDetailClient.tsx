"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  ShoppingBag,
  Clock,
  Truck,
  ShieldCheck,
  Sparkles,
  Minus,
  Plus,
  Star,
  Check,
  RotateCcw,
} from "lucide-react";
import { formatDate, formatINR } from "@/lib/utils";
import { useApp } from "./AppProvider";
import type { ProductRecord } from "@/lib/server/catalog";

interface ReviewItem {
  id: string;
  author_name: string;
  rating: number;
  title: string;
  comment: string;
  is_verified_purchase: number;
  created_at: string;
}

export function ProductDetailClient({
  product,
  reviews,
}: {
  product: ProductRecord;
  reviews: ReviewItem[];
}) {
  const router = useRouter();
  const { user, addToCart, toggleWishlist, wishlistIds, showToast } = useApp();

  const colorVariants = product.variants.filter((v) => v.variant_type === "color");
  const sizeVariants = product.variants.filter((v) => v.variant_type === "size");

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState(colorVariants[0]?.label || "");
  const [selectedSize, setSelectedSize] = useState(sizeVariants[0]?.label || "");
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  // PIN code delivery check
  const [pincode, setPincode] = useState("");
  const [pinResult, setPinResult] = useState<{
    serviceable: boolean;
    shippingFee: number;
    estimatedDaysMin: number;
    estimatedDaysMax: number;
    notice?: string;
    mode: string;
  } | null>(null);
  const [checkingPin, setCheckingPin] = useState(false);

  // Review submission
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const selectedSizeObj = sizeVariants.find((v) => v.label === selectedSize);
  const unitPrice = Math.max(1, product.price + (selectedSizeObj?.price_delta ?? 0));
  const outOfStock = !product.is_made_to_order && product.stock_qty <= 0;
  const isWished = wishlistIds.includes(product.id);
  const hasRealDiscount =
    product.compare_at_price !== null && product.compare_at_price > product.price;

  const images =
    product.images.length > 0
      ? product.images
      : [{ id: "def", product_id: product.id, url: "/images/bouquet-rose-tulip.jpg", alt_text: product.name, sort_order: 0 }];

  const handleAdd = async (buyNow = false) => {
    if (outOfStock) return;
    setBusy(true);
    const ok = await addToCart({
      productId: product.id,
      quantity,
      selectedColor,
      selectedSize,
      personalizationNote: note,
    });
    setBusy(false);
    if (ok && buyNow) {
      router.push("/checkout");
    }
  };

  const checkPincode = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckingPin(true);
    try {
      const res = await fetch(
        `/api/shipping/quote?pincode=${encodeURIComponent(pincode)}&subtotal=${unitPrice * quantity}&leadTimeDays=${product.lead_time_days}`
      );
      const data = await res.json();
      setPinResult(data);
    } finally {
      setCheckingPin(false);
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          rating: reviewRating,
          title: reviewTitle,
          comment: reviewComment,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast(data.error || "Unable to submit review.", "error");
      } else {
        showToast(data.message || "Review submitted for approval.");
        setReviewTitle("");
        setReviewComment("");
      }
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-28 lg:pb-16">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-[#5F5A52] mb-7 flex flex-wrap gap-2 items-center">
          <Link href="/" className="hover:text-[#344E41]">Home</Link>
          <span>/</span>
          <Link href={`/category/${product.category_slug}`} className="hover:text-[#344E41]">
            {product.category_name}
          </Link>
          <span>/</span>
          <span className="text-[#252525] font-medium">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          {/* Image Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="aspect-[3/4] rounded-3xl overflow-hidden bg-[#F3EDE3] border border-[#E5DDD0]">
              <img
                src={images[activeImageIdx]?.url}
                alt={images[activeImageIdx]?.alt_text || product.name}
                className="w-full h-full object-cover"
              />
            </div>
            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {images.map((img, i) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImageIdx(i)}
                    aria-label={`View image ${i + 1}`}
                    className={`aspect-square rounded-xl overflow-hidden border-2 transition-colors ${
                      i === activeImageIdx ? "border-[#344E41]" : "border-transparent opacity-75 hover:opacity-100"
                    }`}
                  >
                    <img src={img.url} alt={img.alt_text} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Details & Controls */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2.5 border-b border-[#E5DDD0] pb-6">
              <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.16em]">
                <Link href={`/category/${product.category_slug}`} className="text-[#5F5A52] hover:text-[#344E41]">
                  {product.category_name}
                </Link>
                <span className="text-[#D4CBB9]">·</span>
                <span className="text-[#5F5A52]">SKU: {product.sku}</span>
                {product.is_made_to_order ? (
                  <span className="bg-[#344E41]/10 text-[#344E41] px-2.5 py-0.5 rounded-full font-medium">
                    Made to Order
                  </span>
                ) : null}
              </div>

              <h1 className="font-serif text-4xl sm:text-[44px] text-[#252525] leading-tight">
                {product.name}
              </h1>

              <div className="flex items-baseline gap-3 pt-1">
                <span className="text-2xl font-semibold text-[#344E41]">
                  {formatINR(unitPrice)}
                </span>
                {hasRealDiscount && (
                  <span className="text-base text-[#5F5A52] line-through">
                    {formatINR(product.compare_at_price!)}
                  </span>
                )}
                <span className="text-xs text-[#5F5A52]">Inclusive of packaging</span>
              </div>

              <p className="text-sm sm:text-[15px] text-[#4A453E] leading-relaxed pt-2">
                {product.description}
              </p>

              <div className="flex flex-wrap gap-3 pt-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#344E41] bg-[#F3EDE3] px-3 py-1.5 rounded-full">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {product.is_made_to_order
                    ? `Handmade lead time: ${product.lead_time_days} working days`
                    : product.stock_qty > 0
                    ? `In stock (${product.stock_qty} ready) · Dispatches in ${product.lead_time_days} days`
                    : "Currently sold out"}
                </span>
                {product.review_count > 0 && product.avg_rating !== null && (
                  <span className="inline-flex items-center gap-1 text-[#C77D60] bg-[#F3EDE3] px-3 py-1.5 rounded-full font-medium">
                    <Star className="w-3.5 h-3.5 fill-[#C77D60]" aria-hidden="true" />
                    {product.avg_rating} ({product.review_count} verified)
                  </span>
                )}
              </div>
            </div>

            {/* Color Variants */}
            {colorVariants.length > 0 && (
              <fieldset className="space-y-2.5">
                <legend className="text-xs uppercase tracking-[0.14em] text-[#5F5A52]">
                  Palette / Color: <span className="text-[#252525] font-medium normal-case tracking-normal">{selectedColor}</span>
                </legend>
                <div className="flex flex-wrap gap-2.5">
                  {colorVariants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedColor(v.label)}
                      aria-pressed={selectedColor === v.label}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-sm transition-colors min-h-[42px] ${
                        selectedColor === v.label
                          ? "border-[#344E41] bg-[#344E41] text-[#FAF7F0]"
                          : "border-[#D8CEC0] bg-[#FAF7F0] text-[#252525] hover:border-[#344E41]"
                      }`}
                    >
                      {v.color_hex && (
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: v.color_hex }}
                          aria-hidden="true"
                        />
                      )}
                      <span>{v.label}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {/* Size Variants */}
            {sizeVariants.length > 0 && (
              <fieldset className="space-y-2.5">
                <legend className="text-xs uppercase tracking-[0.14em] text-[#5F5A52]">
                  Arrangement Size
                </legend>
                <div className="flex flex-wrap gap-2.5">
                  {sizeVariants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedSize(v.label)}
                      aria-pressed={selectedSize === v.label}
                      className={`px-4 py-2 rounded-full border text-sm transition-colors min-h-[42px] ${
                        selectedSize === v.label
                          ? "border-[#344E41] bg-[#344E41] text-[#FAF7F0]"
                          : "border-[#D8CEC0] bg-[#FAF7F0] text-[#252525] hover:border-[#344E41]"
                      }`}
                    >
                      {v.label}
                      {v.price_delta !== 0
                        ? ` (${v.price_delta > 0 ? "+" : ""}${formatINR(v.price_delta)})`
                        : ""}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {/* Personalization Note */}
            <div className="space-y-2">
              <label htmlFor="personalization-note" className="text-xs uppercase tracking-[0.14em] text-[#5F5A52] block">
                Personalization / Gift Card Note (Optional)
              </label>
              <textarea
                id="personalization-note"
                rows={2}
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Write a message for the complimentary card, or preferred ribbon shade..."
                className="w-full bg-white border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm text-[#252525] focus:border-[#344E41] focus:outline-none"
              />
              {product.customization_options.length > 0 && (
                <p className="text-xs text-[#5F5A52]">
                  Available customizations: {product.customization_options.join(" · ")}
                </p>
              )}
            </div>

            {/* Quantity & Primary Actions */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-[#D8CEC0] bg-white rounded-full">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-11 h-11 inline-flex items-center justify-center text-[#252525] hover:text-[#344E41]"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-9 text-center text-sm font-medium" aria-live="polite">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    aria-label="Increase quantity"
                    className="w-11 h-11 inline-flex items-center justify-center text-[#252525] hover:text-[#344E41]"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={outOfStock || busy}
                  onClick={() => void handleAdd(false)}
                  className="flex-1 bg-[#344E41] hover:bg-[#283D33] disabled:bg-[#5F5A52]/60 text-[#FAF7F0] py-3.5 px-6 rounded-full text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors min-h-[48px]"
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  {outOfStock ? "Sold Out" : busy ? "Adding..." : `Add to Bag · ${formatINR(unitPrice * quantity)}`}
                </button>

                <button
                  type="button"
                  onClick={() => void toggleWishlist(product.id)}
                  aria-label={isWished ? "Remove from wishlist" : "Add to wishlist"}
                  aria-pressed={isWished}
                  className="w-12 h-12 rounded-full border border-[#D8CEC0] bg-white hover:border-[#C77D60] inline-flex items-center justify-center shrink-0"
                >
                  <Heart
                    className="w-5 h-5"
                    fill={isWished ? "#C77D60" : "none"}
                    stroke={isWished ? "#C77D60" : "#252525"}
                  />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock || busy}
                onClick={() => void handleAdd(true)}
                className="w-full border border-[#344E41] text-[#344E41] hover:bg-[#F3EDE3] py-3 rounded-full text-sm font-medium transition-colors min-h-[46px]"
              >
                Buy Now — Express Checkout
              </button>
            </div>

            {/* PIN Code Delivery Estimator */}
            <div className="bg-[#F3EDE3]/80 border border-[#E5DDD0] rounded-2xl p-4 space-y-2.5">
              <p className="text-xs font-medium text-[#252525] inline-flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-[#344E41]" aria-hidden="true" />
                Check Pan-India Delivery Estimate
              </p>
              <form onSubmit={checkPincode} className="flex gap-2">
                <label htmlFor="pdp-pincode" className="visually-hidden">
                  6-digit Indian PIN code
                </label>
                <input
                  id="pdp-pincode"
                  type="text"
                  inputMode="numeric"
                  pattern="[1-9][0-9]{5}"
                  maxLength={6}
                  required
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter 6-digit PIN code"
                  className="flex-1 bg-[#FAF7F0] border border-[#D8CEC0] rounded-full px-4 py-2 text-sm focus:border-[#344E41] focus:outline-none min-h-[42px]"
                />
                <button
                  type="submit"
                  disabled={checkingPin}
                  className="bg-[#344E41] text-[#FAF7F0] px-5 py-2 rounded-full text-xs font-medium hover:bg-[#283D33] min-h-[42px]"
                >
                  {checkingPin ? "..." : "Check"}
                </button>
              </form>
              {pinResult && (
                <div className="text-xs pt-1 space-y-1">
                  {pinResult.serviceable ? (
                    <p className="text-[#344E41] font-medium inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Estimated delivery: {pinResult.estimatedDaysMin}–{pinResult.estimatedDaysMax} days ·{" "}
                      {pinResult.shippingFee === 0 ? "Free Shipping" : `Shipping ${formatINR(pinResult.shippingFee)}`}
                    </p>
                  ) : (
                    <p className="text-[#9A3327]">{pinResult.notice || "Please enter a valid PIN code."}</p>
                  )}
                  {pinResult.mode === "demo" && pinResult.notice && (
                    <p className="text-[11px] text-[#5F5A52]">{pinResult.notice}</p>
                  )}
                </div>
              )}
            </div>

            {/* Materials, Care, Shipping & Returns Disclosures */}
            <div className="divide-y divide-[#E5DDD0] border-y border-[#E5DDD0] text-sm">
              <div className="py-4 space-y-1.5">
                <h2 className="font-serif text-xl text-[#252525] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#C77D60]" aria-hidden="true" />
                  Materials & Craftsmanship
                </h2>
                <p className="text-[#5F5A52] leading-relaxed">{product.materials}</p>
              </div>
              <div className="py-4 space-y-1.5">
                <h2 className="font-serif text-xl text-[#252525] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#344E41]" aria-hidden="true" />
                  Care Instructions
                </h2>
                <p className="text-[#5F5A52] leading-relaxed">{product.care_instructions}</p>
              </div>
              <div className="py-4 space-y-1.5">
                <h2 className="font-serif text-xl text-[#252525] flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-[#344E41]" aria-hidden="true" />
                  Shipping & Returns
                </h2>
                <p className="text-[#5F5A52] leading-relaxed">
                  Packaged in protective cushioning for pan-India courier delivery. Because
                  handmade and personalized pieces are crafted individually, returns apply
                  to damaged or incorrect arrivals reported within 48 hours of delivery.{" "}
                  <Link href="/policies/returns" className="underline text-[#344E41]">
                    Read full policy
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Genuine Customer Reviews Section */}
        <section className="mt-20 pt-12 border-t border-[#E5DDD0] grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-5">
            <h2 className="font-serif text-3xl text-[#252525]">
              Customer Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <div className="bg-[#F3EDE3]/60 border border-[#E5DDD0] rounded-2xl p-6 text-sm text-[#5F5A52]">
                No approved reviews yet for this handmade piece. We never fabricate
                ratings — be the first genuine buyer to share your thoughts.
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((r) => (
                  <article key={r.id} className="bg-white border border-[#E5DDD0] rounded-2xl p-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex gap-0.5 text-[#C77D60]" aria-label={`${r.rating} stars`}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className="w-4 h-4" fill={i < r.rating ? "#C77D60" : "none"} />
                        ))}
                      </div>
                      <span className="text-xs text-[#5F5A52]">{formatDate(r.created_at)}</span>
                    </div>
                    {r.title && <h3 className="font-serif text-xl text-[#252525]">{r.title}</h3>}
                    <p className="text-sm text-[#4A453E] leading-relaxed">{r.comment}</p>
                    <p className="text-xs text-[#5F5A52]">
                      {r.author_name} {r.is_verified_purchase ? "· Verified Purchase" : ""}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="bg-[#F3EDE3]/70 border border-[#E5DDD0] rounded-2xl p-6 space-y-4">
              <h3 className="font-serif text-2xl text-[#252525]">Write a Review</h3>
              {!user ? (
                <p className="text-sm text-[#5F5A52]">
                  Please{" "}
                  <Link href="/account/login" className="underline text-[#344E41] font-medium">
                    sign in
                  </Link>{" "}
                  to submit a review for this product.
                </p>
              ) : (
                <form onSubmit={submitReview} className="space-y-3.5">
                  <div>
                    <label htmlFor="review-rating" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">
                      Rating
                    </label>
                    <select
                      id="review-rating"
                      value={reviewRating}
                      onChange={(e) => setReviewRating(Number(e.target.value))}
                      className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
                    >
                      <option value={5}>5 Stars — Loved it</option>
                      <option value={4}>4 Stars — Very lovely</option>
                      <option value={3}>3 Stars — Good</option>
                      <option value={2}>2 Stars — Fair</option>
                      <option value={1}>1 Star — Needs improvement</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="review-title" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">
                      Headline (Optional)
                    </label>
                    <input
                      id="review-title"
                      type="text"
                      value={reviewTitle}
                      onChange={(e) => setReviewTitle(e.target.value)}
                      className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="review-comment" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">
                      Your honest experience
                    </label>
                    <textarea
                      id="review-comment"
                      rows={3}
                      required
                      minLength={10}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="w-full bg-[#344E41] text-[#FAF7F0] py-3 rounded-full text-sm font-medium hover:bg-[#283D33] min-h-[46px]"
                  >
                    {reviewSubmitting ? "Submitting..." : "Submit Review"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Sticky Mobile Add to Cart Bar */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 bg-[#FAF7F0]/95 backdrop-blur-md border-t border-[#E5DDD0] px-4 py-3 flex items-center gap-3 shadow-[0_-8px_24px_-12px_rgba(37,37,37,0.16)]">
        <div className="min-w-0">
          <p className="text-[11px] text-[#5F5A52] truncate">{product.name}</p>
          <p className="text-base font-semibold text-[#344E41]">{formatINR(unitPrice * quantity)}</p>
        </div>
        <button
          type="button"
          disabled={outOfStock || busy}
          onClick={() => void handleAdd(false)}
          className="ml-auto bg-[#344E41] text-[#FAF7F0] px-6 py-3 rounded-full text-sm font-medium min-h-[46px] shrink-0"
        >
          {outOfStock ? "Sold Out" : busy ? "Adding..." : "Add to Bag"}
        </button>
      </div>
    </>
  );
}
