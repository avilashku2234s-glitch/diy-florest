import React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { listCategories, queryProducts } from "@/lib/server/catalog";
import { ShopCatalogClient } from "@/components/ShopCatalogClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = listCategories(false).find((c) => c.slug === slug);
  if (!cat) return { title: "Collection Not Found" };
  return {
    title: cat.name,
    description: cat.description,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const categories = listCategories(false);
  const current = categories.find((c) => c.slug === slug);
  if (!current) notFound();

  const { products, total } = queryProducts({
    category: current.slug,
    limit: 12,
    offset: 0,
  });

  return (
    <ShopCatalogClient
      initialCategory={current.slug}
      categories={categories}
      initialProducts={products}
      initialTotal={total}
      pageTitle={current.name}
      pageDescription={current.description}
    />
  );
}
