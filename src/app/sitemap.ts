import type { MetadataRoute } from "next";
import { listCategories, queryProducts } from "@/lib/server/catalog";
import { serverEnv } from "@/lib/server/env";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = serverEnv.appUrl;
  const categories = listCategories(false);
  const { products } = queryProducts({ limit: 100 });

  const staticRoutes = [
    "",
    "/shop",
    "/custom-order",
    "/about",
    "/contact",
    "/faq",
    "/track-order",
    "/policies/shipping",
    "/policies/returns",
    "/policies/privacy",
    "/policies/terms",
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
  }));

  const categoryRoutes = categories.map((c) => ({
    url: `${base}/category/${c.slug}`,
    lastModified: new Date(),
  }));

  const productRoutes = products.map((p) => ({
    url: `${base}/product/${p.slug}`,
    lastModified: new Date(p.created_at),
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
