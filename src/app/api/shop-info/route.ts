import { NextResponse } from "next/server";
import { getDb, getStoreSettings } from "@/lib/db";
import { getCurrentUser } from "@/lib/server/auth";
import { getCustomerAvailableBalance } from "@/lib/server/referrals";

export async function GET() {
  const settings = getStoreSettings();
  const user = await getCurrentUser();
  let availableCommission = 0;

  if (user) {
    const db = getDb();
    availableCommission = getCustomerAvailableBalance(db, user.id);
  }

  return NextResponse.json({
    shop: {
      shop_name: settings.shop_name || "DIY Florest Handmade Studio",
      business_address: settings.business_address || "",
      shop_landmark: settings.shop_landmark || "",
      shop_maps_url: settings.shop_maps_url || "",
      shop_pickup_note: settings.shop_pickup_note || "",
      support_hours: settings.support_hours || "",
      contact_phone: settings.contact_phone || "",
      contact_email: settings.contact_email || "",
    },
    availableCommission,
  });
}
