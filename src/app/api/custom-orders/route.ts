import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/server/auth";
import { saveSafeUploadedImage } from "@/lib/server/uploads";
import {
  checkRateLimit,
  generateId,
  getClientIp,
  safeErrorMessage,
  sanitizeText,
  verifySameOrigin,
} from "@/lib/server/security";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const ip = getClientIp(req);
  const rl = checkRateLimit(`custom_order:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again later." },
      { status: 429 }
    );
  }

  try {
    const user = await getCurrentUser();
    const contentType = req.headers.get("content-type") || "";

    let customerName = "";
    let customerEmail = "";
    let customerPhone = "";
    let productType = "";
    let preferredColors = "";
    let approximateSize = "";
    let budgetRange = "";
    let personalizationDetails = "";
    let neededByDate = "";
    const imageUrls: string[] = [];

    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      customerName = sanitizeText(String(fd.get("customerName") || ""), 100);
      customerEmail = sanitizeText(String(fd.get("customerEmail") || ""), 160);
      customerPhone = sanitizeText(String(fd.get("customerPhone") || ""), 20);
      productType = sanitizeText(String(fd.get("productType") || ""), 100);
      preferredColors = sanitizeText(String(fd.get("preferredColors") || ""), 200);
      approximateSize = sanitizeText(String(fd.get("approximateSize") || ""), 80);
      budgetRange = sanitizeText(String(fd.get("budgetRange") || ""), 80);
      personalizationDetails = sanitizeText(String(fd.get("personalizationDetails") || ""), 1000);
      neededByDate = sanitizeText(String(fd.get("neededByDate") || ""), 30);

      const files = fd.getAll("referenceImages").filter((f): f is File => f instanceof File && f.size > 0);
      for (const file of files.slice(0, 4)) {
        const saved = await saveSafeUploadedImage(file);
        imageUrls.push(saved.url);
      }
    } else {
      const json = (await req.json()) as Record<string, string>;
      customerName = sanitizeText(json.customerName || "", 100);
      customerEmail = sanitizeText(json.customerEmail || "", 160);
      customerPhone = sanitizeText(json.customerPhone || "", 20);
      productType = sanitizeText(json.productType || "", 100);
      preferredColors = sanitizeText(json.preferredColors || "", 200);
      approximateSize = sanitizeText(json.approximateSize || "", 80);
      budgetRange = sanitizeText(json.budgetRange || "", 80);
      personalizationDetails = sanitizeText(json.personalizationDetails || "", 1000);
      neededByDate = sanitizeText(json.neededByDate || "", 30);
    }

    if (
      customerName.length < 2 ||
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(customerEmail) ||
      customerPhone.replace(/\D/g, "").length < 10 ||
      !productType ||
      !preferredColors
    ) {
      return NextResponse.json(
        { error: "Please fill in all required fields including name, email, 10-digit phone, product type, and colors." },
        { status: 400 }
      );
    }

    const id = generateId("cust");
    const db = getDb();
    db.prepare(
      `INSERT INTO custom_orders (
        id, user_id, customer_name, customer_email, customer_phone,
        product_type, preferred_colors, approximate_size, budget_range,
        personalization_details, reference_image_urls_json, needed_by_date, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new')`
    ).run(
      id,
      user?.id ?? null,
      customerName,
      customerEmail.toLowerCase(),
      customerPhone,
      productType,
      preferredColors,
      approximateSize || "Standard",
      budgetRange || "Flexible",
      personalizationDetails || "No additional notes provided.",
      JSON.stringify(imageUrls),
      neededByDate
    );

    return NextResponse.json(
      {
        id,
        referenceImages: imageUrls,
        message: "Thank you! Your custom order request has been saved for our studio team to review.",
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: safeErrorMessage(err, "Unable to submit custom request right now.") },
      { status: 400 }
    );
  }
}
