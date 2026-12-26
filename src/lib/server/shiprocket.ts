import "server-only";
import { serverEnv } from "./env";
import { getStoreSettings } from "@/lib/db";

export interface ShippingQuote {
  mode: "live" | "demo";
  serviceable: boolean;
  pincode: string;
  shippingFee: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  courierName: string;
  notice?: string;
}

let cachedToken: { token: string; expiresAt: number } | null = null;

async function getShiprocketToken(): Promise<string> {
  if (serverEnv.shiprocketToken) return serverEnv.shiprocketToken;
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.token;
  }
  const res = await fetch("https://apiv2.shiprocket.in/v1/external/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: serverEnv.shiprocketEmail,
      password: serverEnv.shiprocketPassword,
    }),
  });
  if (!res.ok) throw new Error("Shiprocket authentication failed.");
  const data = (await res.json()) as { token: string };
  cachedToken = {
    token: data.token,
    expiresAt: Date.now() + 9 * 24 * 60 * 60 * 1000, // ~9 days
  };
  return data.token;
}

export async function calculateShippingQuote(params: {
  pincode: string;
  subtotal: number;
  leadTimeDays?: number;
  weightKg?: number;
}): Promise<ShippingQuote> {
  const settings = getStoreSettings();
  const cleanPin = params.pincode.replace(/\D/g, "");
  const freeThreshold = Number(settings.free_shipping_threshold || 1499);
  const flatFee = Number(settings.flat_shipping_fee || 79);
  const lead = Math.max(0, params.leadTimeDays ?? 0);

  if (!/^[1-9]\d{5}$/.test(cleanPin)) {
    return {
      mode: serverEnv.isShiprocketLive ? "live" : "demo",
      serviceable: false,
      pincode: cleanPin,
      shippingFee: flatFee,
      estimatedDaysMin: 4 + lead,
      estimatedDaysMax: 7 + lead,
      courierName: "Invalid PIN",
      notice: "Please enter a valid 6-digit Indian PIN code.",
    };
  }

  // Attempt live Shiprocket quote if configured
  if (serverEnv.isShiprocketLive && serverEnv.shiprocketPickupPincode) {
    try {
      const token = await getShiprocketToken();
      const url = new URL(
        "https://apiv2.shiprocket.in/v1/external/courier/serviceability/"
      );
      url.searchParams.set("pickup_postcode", serverEnv.shiprocketPickupPincode);
      url.searchParams.set("delivery_postcode", cleanPin);
      url.searchParams.set("weight", String(params.weightKg ?? 0.5));
      url.searchParams.set("cod", "0");

      const res = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = (await res.json()) as {
          data?: {
            available_courier_companies?: Array<{
              courier_name: string;
              rate: number;
              estimated_delivery_days: string;
            }>;
          };
        };
        const list = json.data?.available_courier_companies ?? [];
        if (list.length > 0) {
          list.sort((a, b) => a.rate - b.rate);
          const best = list[0];
          const days = Number(best.estimated_delivery_days) || 5;
          const free = params.subtotal >= freeThreshold;
          return {
            mode: "live",
            serviceable: true,
            pincode: cleanPin,
            shippingFee: free ? 0 : Math.round(best.rate),
            estimatedDaysMin: Math.max(2, days - 1) + lead,
            estimatedDaysMax: days + 1 + lead,
            courierName: best.courier_name,
          };
        }
      }
    } catch {
      // Fall through to transparent fallback rate
    }
  }

  // Clearly labeled development / fallback PIN-zone estimation
  const firstDigit = Number(cleanPin[0]);
  const isMetroZone = ["11", "40", "56", "60", "50", "70", "41", "38"].some((p) =>
    cleanPin.startsWith(p)
  );
  const isRemote = firstDigit === 7 || firstDigit === 8 || firstDigit === 1;
  const transitMin = isMetroZone ? 3 : isRemote ? 5 : 4;
  const transitMax = isMetroZone ? 5 : isRemote ? 8 : 6;
  const free = params.subtotal >= freeThreshold;

  return {
    mode: "demo",
    serviceable: true,
    pincode: cleanPin,
    shippingFee: free ? 0 : flatFee,
    estimatedDaysMin: transitMin + lead,
    estimatedDaysMax: transitMax + lead,
    courierName: "Standard Tracked Courier (Demo Estimator)",
    notice: serverEnv.isShiprocketLive
      ? undefined
      : "Shiprocket credentials not configured — showing configurable store shipping estimate.",
  };
}

export async function createShiprocketShipment(params: {
  orderNumber: string;
  customerName: string;
  email: string;
  phone: string;
  address: {
    house_flat: string;
    street: string;
    landmark?: string;
    city: string;
    state: string;
    pincode: string;
  };
  items: Array<{ name: string; sku: string; quantity: number; price: number }>;
  totalAmount: number;
  paymentMethod: string;
}): Promise<{ mode: "live" | "demo"; shipmentId: string; orderId: string; notice?: string }> {
  if (!serverEnv.isShiprocketLive) {
    return {
      mode: "demo",
      orderId: `SR-DEMO-${params.orderNumber}`,
      shipmentId: `SHP-DEMO-${Date.now().toString().slice(-6)}`,
      notice:
        "Shiprocket credentials are not configured. Recorded a demo shipment placeholder — update tracking manually or configure Shiprocket env vars.",
    };
  }

  const token = await getShiprocketToken();
  const payload = {
    order_id: params.orderNumber,
    order_date: new Date().toISOString().slice(0, 16).replace("T", " "),
    pickup_location: serverEnv.shiprocketPickupLocation,
    billing_customer_name: params.customerName,
    billing_last_name: "",
    billing_address: `${params.address.house_flat}, ${params.address.street}`,
    billing_address_2: params.address.landmark ?? "",
    billing_city: params.address.city,
    billing_pincode: params.address.pincode,
    billing_state: params.address.state,
    billing_country: "India",
    billing_email: params.email,
    billing_phone: params.phone.replace(/\D/g, "").slice(-10),
    shipping_is_billing: true,
    order_items: params.items.map((it) => ({
      name: it.name,
      sku: it.sku,
      units: it.quantity,
      selling_price: it.price,
    })),
    payment_method: params.paymentMethod === "cod" ? "COD" : "Prepaid",
    sub_total: params.totalAmount,
    length: 25,
    breadth: 20,
    height: 15,
    weight: 0.5,
  };

  const res = await fetch(
    "https://apiv2.shiprocket.in/v1/external/orders/create/adhoc",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) {
    throw new Error(`Shiprocket shipment creation failed (${res.status}).`);
  }
  const data = (await res.json()) as {
    order_id?: number | string;
    shipment_id?: number | string;
  };
  return {
    mode: "live",
    orderId: String(data.order_id ?? ""),
    shipmentId: String(data.shipment_id ?? ""),
  };
}
