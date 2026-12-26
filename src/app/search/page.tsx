import React from "react";
import type { Metadata } from "next";
import { listCategories, queryProducts } from "@/lib/server/catalog";
import { ShopCatalogClient } from "@/components/ShopCatalogClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search Results",
  description: "Search handmade pipe cleaner flowers, gifts, and accessories at DIY Florest.",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const categories = listCategories(false);
  const { products, total } = queryProducts({
    search: q || undefined,
    limit: 24,
  });

  return (
    <ShopCatalogClient
      initialQuery={q}
      categories={categories}
      initialProducts={products}
      initialTotal={total}
      pageTitle={q ? `Results for “${q}”` : "Search Our Studio"}
      pageDescription={
        q
          ? `Found ${total} matching handmade creation${total === 1 ? "" : "s"}.`
          : "Search across flower bouquets, mini bouquets, gifts, decor, and accessories."
      }
    />
  );
}
