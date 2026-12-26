import { NextRequest, NextResponse } from "next/server";
import { calculateShippingQuote } from "@/lib/server/shiprocket";

export async function GET(req: NextRequest) {
  const pincode = req.nextUrl.searchParams.get("pincode") || "";
  const subtotal = Number(req.nextUrl.searchParams.get("subtotal") || 0);
  const leadTimeDays = Number(req.nextUrl.searchParams.get("leadTimeDays") || 0);

  const quote = await calculateShippingQuote({
    pincode,
    subtotal: Number.isFinite(subtotal) ? subtotal : 0,
    leadTimeDays: Number.isFinite(leadTimeDays) ? leadTimeDays : 0,
  });

  return NextResponse.json(quote);
}
