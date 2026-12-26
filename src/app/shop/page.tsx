import React from "react";
import type { Metadata } from "next";
import { listCategories, queryProducts } from "@/lib/server/catalog";
import { ShopCatalogClient } from "@/components/ShopCatalogClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop All Handmade Creations",
  description:
    "Browse handmade pipe cleaner flower bouquets, mini bouquets, botanical decor, accessories, and custom keepsake gifts in India.",
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const categories = listCategories(false);
  const sort = (sp.sort as "popular" | "newest" | "price_asc" | "price_desc") || "popular";
  const category = sp.category || "all";
  const q = sp.q || "";

  const { products, total } = queryProducts({
    category: category === "all" ? undefined : category,
    search: q || undefined,
    sort,
    limit: 12,
    offset: 0,
  });

  return (
    <ShopCatalogClient
      initialCategory={category}
      initialQuery={q}
      initialSort={sort}
      categories={categories}
      initialProducts={products}
      initialTotal={total}
      pageTitle="Shop All Creations"
      pageDescription="Hand-twisted chenille flower bouquets, petite gifts, decorative accents, and bespoke keepsake boxes — all crafted with patience and shipped pan-India."
    />
  );
}
