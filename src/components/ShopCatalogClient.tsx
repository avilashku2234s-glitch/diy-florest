"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { ProductCard, type ProductCardData } from "./ProductCard";

export function ShopCatalogClient({
  initialCategory = "all",
  initialQuery = "",
  initialSort = "popular",
  categories,
  initialProducts,
  initialTotal,
  pageTitle,
  pageDescription,
}: {
  initialCategory?: string;
  initialQuery?: string;
  initialSort?: string;
  categories: Array<{ id: string; name: string; slug: string }>;
  initialProducts: ProductCardData[];
  initialTotal: number;
  pageTitle: string;
  pageDescription: string;
}) {
  const [products, setProducts] = useState<ProductCardData[]>(initialProducts);
  const [total, setTotal] = useState(initialTotal);
  const [search, setSearch] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [availability, setAvailability] = useState("all");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [sort, setSort] = useState(initialSort);
  const [loading, setLoading] = useState(false);
  const [offset, setOffset] = useState(0);
  const LIMIT = 12;

  const fetchCatalog = useCallback(
    async (opts: {
      q: string;
      cat: string;
      avail: string;
      maxP: string;
      srt: string;
      off: number;
      append?: boolean;
    }) => {
      setLoading(true);
      try {
        const sp = new URLSearchParams();
        if (opts.q.trim()) sp.set("q", opts.q.trim());
        if (opts.cat && opts.cat !== "all") sp.set("category", opts.cat);
        if (opts.avail !== "all") sp.set("availability", opts.avail);
        if (opts.maxP) sp.set("maxPrice", opts.maxP);
        if (opts.srt) sp.set("sort", opts.srt);
        sp.set("limit", String(LIMIT));
        sp.set("offset", String(opts.off));

        const res = await fetch(`/api/catalog?${sp.toString()}`, { cache: "no-store" });
        const data = (await res.json()) as {
          products: ProductCardData[];
          total: number;
        };
        if (opts.append) {
          setProducts((prev) => [...prev, ...data.products]);
        } else {
          setProducts(data.products);
        }
        setTotal(data.total);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Sync if user navigates via category/search prop changes
  useEffect(() => {
    setCategory(initialCategory);
    setSearch(initialQuery);
    setSort(initialSort);
    setProducts(initialProducts);
    setTotal(initialTotal);
    setOffset(0);
  }, [initialCategory, initialQuery, initialSort, initialProducts, initialTotal]);

  const applyFilters = (overrides?: Partial<{ q: string; cat: string; avail: string; maxP: string; srt: string }>) => {
    const q = overrides?.q ?? search;
    const cat = overrides?.cat ?? category;
    const avail = overrides?.avail ?? availability;
    const maxP = overrides?.maxP ?? maxPrice;
    const srt = overrides?.srt ?? sort;
    setOffset(0);
    void fetchCatalog({ q, cat, avail, maxP, srt, off: 0, append: false });
  };

  const handleReset = () => {
    setSearch("");
    setCategory(initialCategory);
    setAvailability("all");
    setMaxPrice("");
    setSort("popular");
    setOffset(0);
    void fetchCatalog({
      q: "",
      cat: initialCategory,
      avail: "all",
      maxP: "",
      srt: "popular",
      off: 0,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-2xl mb-10 space-y-3">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">
          DIY Florest Collection
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#252525] leading-tight">
          {pageTitle}
        </h1>
        <p className="text-sm sm:text-base text-[#5F5A52] leading-relaxed">
          {pageDescription}
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-[#F3EDE3]/80 border border-[#E5DDD0] rounded-2xl p-4 sm:p-5 mb-10 space-y-4">
        <search>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyFilters();
            }}
            className="grid grid-cols-1 md:grid-cols-12 gap-3"
          >
            <div className="md:col-span-4 relative">
              <label htmlFor="shop-search" className="visually-hidden">
                Search products
              </label>
              <Search
                className="w-4 h-4 text-[#5F5A52] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="shop-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search bouquets, gifts, SKUs..."
                className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-full pl-10 pr-4 py-2.5 text-sm text-[#252525] focus:border-[#344E41] focus:outline-none min-h-[44px]"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="shop-category" className="visually-hidden">
                Category
              </label>
              <select
                id="shop-category"
                value={category}
                onChange={(e) => {
                  const v = e.target.value;
                  setCategory(v);
                  applyFilters({ cat: v });
                }}
                className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-full px-4 py-2.5 text-sm text-[#252525] focus:border-[#344E41] min-h-[44px]"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="shop-availability" className="visually-hidden">
                Availability
              </label>
              <select
                id="shop-availability"
                value={availability}
                onChange={(e) => {
                  const v = e.target.value;
                  setAvailability(v);
                  applyFilters({ avail: v });
                }}
                className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-full px-4 py-2.5 text-sm text-[#252525] focus:border-[#344E41] min-h-[44px]"
              >
                <option value="all">All Availability</option>
                <option value="in_stock">Ready to Ship</option>
                <option value="made_to_order">Made to Order</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="shop-maxprice" className="visually-hidden">
                Maximum price
              </label>
              <select
                id="shop-maxprice"
                value={maxPrice}
                onChange={(e) => {
                  const v = e.target.value;
                  setMaxPrice(v);
                  applyFilters({ maxP: v });
                }}
                className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-full px-4 py-2.5 text-sm text-[#252525] focus:border-[#344E41] min-h-[44px]"
              >
                <option value="">Any Price</option>
                <option value="599">Under ₹599</option>
                <option value="1000">Under ₹1,000</option>
                <option value="1500">Under ₹1,500</option>
                <option value="2500">Under ₹2,500</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="shop-sort" className="visually-hidden">
                Sort by
              </label>
              <select
                id="shop-sort"
                value={sort}
                onChange={(e) => {
                  const v = e.target.value;
                  setSort(v);
                  applyFilters({ srt: v });
                }}
                className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-full px-4 py-2.5 text-sm text-[#252525] focus:border-[#344E41] min-h-[44px]"
              >
                <option value="popular">Sort: Popular</option>
                <option value="newest">Sort: Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </form>
        </search>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5F5A52]">
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            Showing {products.length} of {total} handmade piece{total === 1 ? "" : "s"}
          </span>
          {(search || availability !== "all" || maxPrice || category !== initialCategory) && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 text-[#344E41] hover:text-[#C77D60] font-medium"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Product Grid */}
      {loading && products.length === 0 ? (
        <div className="py-20 text-center text-[#5F5A52]">Loading handmade creations...</div>
      ) : products.length === 0 ? (
        <div className="bg-[#F3EDE3]/60 border border-[#E5DDD0] rounded-3xl py-16 px-6 text-center space-y-3">
          <h2 className="font-serif text-3xl text-[#252525]">No matching pieces found</h2>
          <p className="text-sm text-[#5F5A52] max-w-md mx-auto">
            Try adjusting your filters or search keyword, or ask us to craft something custom just for you.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-2 bg-[#344E41] text-[#FAF7F0] px-6 py-2.5 rounded-full text-sm font-medium hover:bg-[#283D33]"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-7">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          {products.length < total && (
            <div className="text-center mt-12">
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  const nextOffset = offset + LIMIT;
                  setOffset(nextOffset);
                  void fetchCatalog({
                    q: search,
                    cat: category,
                    avail: availability,
                    maxP: maxPrice,
                    srt: sort,
                    off: nextOffset,
                    append: true,
                  });
                }}
                className="border border-[#344E41] text-[#344E41] hover:bg-[#344E41] hover:text-[#FAF7F0] px-8 py-3 rounded-full text-sm font-medium transition-colors min-h-[46px]"
              >
                {loading ? "Loading..." : `Load More (${total - products.length} left)`}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
