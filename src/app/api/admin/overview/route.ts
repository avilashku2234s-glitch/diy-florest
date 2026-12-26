import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/server/auth";
import { getIntegrationStatus } from "@/lib/server/env";
import { safeErrorMessage } from "@/lib/server/security";

export async function GET() {
  try {
    await requireAdmin();
    const db = getDb();

    const totalOrders = (
      db.prepare("SELECT COUNT(*) AS cnt FROM orders").get() as { cnt: number }
    ).cnt;
    const totalRevenue = (
      db
        .prepare(
          "SELECT COALESCE(SUM(total_amount), 0) AS total FROM orders WHERE payment_status IN ('paid', 'cod_pending') AND order_status IN ('completed', 'delivered')"
        )
        .get() as { total: number }
    ).total;
    const pendingOrders = (
      db
        .prepare(
          "SELECT COUNT(*) AS cnt FROM orders WHERE order_status IN ('reserved', 'placed', 'confirmed', 'preparing', 'ready_for_pickup', 'ready_to_ship')"
        )
        .get() as { cnt: number }
    ).cnt;
    const completedOrders = (
      db
        .prepare("SELECT COUNT(*) AS cnt FROM orders WHERE order_status IN ('completed', 'delivered')")
        .get() as { cnt: number }
    ).cnt;
    const totalProducts = (
      db.prepare("SELECT COUNT(*) AS cnt FROM products WHERE is_active = 1").get() as { cnt: number }
    ).cnt;
    const lowStockProducts = db
      .prepare(
        "SELECT id, name, sku, stock_qty, low_stock_threshold, is_made_to_order FROM products WHERE is_active = 1 AND is_made_to_order = 0 AND stock_qty <= low_stock_threshold ORDER BY stock_qty ASC LIMIT 10"
      )
      .all();
    const newCustomers = (
      db
        .prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'customer'")
        .get() as { cnt: number }
    ).cnt;
    const customRequestsCount = (
      db
        .prepare("SELECT COUNT(*) AS cnt FROM custom_orders WHERE status IN ('new', 'reviewing')")
        .get() as { cnt: number }
    ).cnt;
    const pendingReviews = (
      db
        .prepare("SELECT COUNT(*) AS cnt FROM reviews WHERE is_approved = 0")
        .get() as { cnt: number }
    ).cnt;
    const pendingCommissions = (
      db
        .prepare(
          "SELECT COALESCE(SUM(commission_amount), 0) AS total FROM referral_commissions WHERE status IN ('pending', 'under_review')"
        )
        .get() as { total: number }
    ).total;
    const recentOrders = db
      .prepare(
        `SELECT id, order_number, customer_name, total_amount, order_status, payment_status, payment_method, created_at
         FROM orders ORDER BY created_at DESC LIMIT 8`
      )
      .all();

    return NextResponse.json({
      stats: {
        totalOrders,
        totalRevenue,
        pendingOrders,
        completedOrders,
        totalProducts,
        lowStockCount: lowStockProducts.length,
        newCustomers,
        customRequestsCount,
        pendingReviews,
        pendingCommissions,
      },
      lowStockProducts,
      recentOrders,
      integrations: getIntegrationStatus(),
    });
  } catch (err) {
    const msg = safeErrorMessage(err);
    const status = msg.includes("Admin") ? 403 : 401;
    return NextResponse.json({ error: msg }, { status });
  }
}
