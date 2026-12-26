import { NextRequest, NextResponse } from "next/server";
import { queryProducts, listCategories } from "@/lib/server/catalog";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const { products, total } = queryProducts({
    search: sp.get("q") ?? undefined,
    category: sp.get("category") ?? undefined,
    minPrice: sp.get("minPrice") ? Number(sp.get("minPrice")) : undefined,
    maxPrice: sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined,
    availability: (sp.get("availability") as "all" | "in_stock" | "made_to_order") ?? "all",
    featured: sp.get("featured") === "true",
    bestseller: sp.get("bestseller") === "true",
    newArrival: sp.get("newArrival") === "true",
    sort: (sp.get("sort") as "newest" | "price_asc" | "price_desc" | "popular") ?? "popular",
    limit: sp.get("limit") ? Number(sp.get("limit")) : 24,
    offset: sp.get("offset") ? Number(sp.get("offset")) : 0,
  });

  return NextResponse.json({
    products,
    total,
    categories: listCategories(),
  });
}
