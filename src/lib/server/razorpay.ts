import "server-only";
import crypto from "crypto";
import { serverEnv } from "./env";
import { hmacSha256, timingSafeEqualHex } from "./security";

export interface RazorpayOrderResult {
  mode: "live" | "test" | "demo";
  razorpayOrderId: string;
  amountPaise: number;
  currency: "INR";
  publicKeyId: string | null;
  demoModeNotice?: string;
}

/** Create a Razorpay order on the server using official REST API (or labeled demo mode if unconfigured). */
export async function createRazorpayOrder(params: {
  amountInr: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrderResult> {
  const amountPaise = Math.round(params.amountInr * 100);
  if (amountPaise <= 0) {
    throw new Error("Order amount must be greater than zero.");
  }

  if (!serverEnv.isRazorpayLive) {
    const demoId = `order_demo_${crypto.randomBytes(8).toString("hex")}`;
    return {
      mode: "demo",
      razorpayOrderId: demoId,
      amountPaise,
      currency: "INR",
      publicKeyId: null,
      demoModeNotice:
        "Razorpay API credentials are not configured. Running in Development / Demo Payment Mode.",
    };
  }

  const authHeader = Buffer.from(
    `${serverEnv.razorpayKeyId}:${serverEnv.razorpayKeySecret}`
  ).toString("base64");

  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${authHeader}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: "INR",
      receipt: params.receipt.slice(0, 40),
      notes: params.notes ?? {},
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Razorpay order creation failed (${res.status}): ${text.slice(0, 120)}`);
  }

  const data = (await res.json()) as { id: string; amount: number; currency: string };
  return {
    mode: serverEnv.razorpayKeyId.startsWith("rzp_live_") ? "live" : "test",
    razorpayOrderId: data.id,
    amountPaise: data.amount,
    currency: "INR",
    publicKeyId: serverEnv.razorpayKeyId,
  };
}

/** Verify Razorpay checkout signature strictly on the server with timing-safe HMAC-SHA256. */
export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
}): boolean {
  if (!serverEnv.isRazorpayLive) return false;
  const expected = hmacSha256(
    serverEnv.razorpayKeySecret,
    `${params.razorpayOrderId}|${params.razorpayPaymentId}`
  );
  return timingSafeEqualHex(expected, params.signature);
}

/** Verify Razorpay webhook signature using dedicated RAZORPAY_WEBHOOK_SECRET. */
export function verifyRazorpayWebhookSignature(
  rawBody: string,
  receivedSignature: string
): boolean {
  const secret = serverEnv.razorpayWebhookSecret;
  if (!secret || !receivedSignature) return false;
  const expected = hmacSha256(secret, rawBody);
  return timingSafeEqualHex(expected, receivedSignature);
}

/** Generate a server-signed demo verification token (used ONLY when Razorpay is unconfigured & DEMO_MODE=true). */
export function signDemoPayment(orderId: string, razorpayOrderId: string): string {
  return hmacSha256(serverEnv.authSecret, `demo-pay:${orderId}:${razorpayOrderId}`);
}

export function verifyDemoPaymentSignature(
  orderId: string,
  razorpayOrderId: string,
  demoSignature: string
): boolean {
  if (!serverEnv.demoMode || serverEnv.isRazorpayLive) return false;
  const expected = signDemoPayment(orderId, razorpayOrderId);
  return timingSafeEqualHex(expected, demoSignature);
}
