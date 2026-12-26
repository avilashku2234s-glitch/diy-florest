import "server-only";
import crypto from "crypto";

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET?.trim();
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV === "production" && process.env.DEMO_MODE !== "true") {
    throw new Error(
      "SECURITY ERROR: AUTH_SECRET must be set to at least 32 characters in production."
    );
  }
  // Ephemeral process-local secret fallback for development/build only (never hardcoded)
  const g = globalThis as unknown as { __diyFlorestDevSecret?: string };
  if (!g.__diyFlorestDevSecret) {
    g.__diyFlorestDevSecret = crypto.randomBytes(32).toString("hex");
  }
  return g.__diyFlorestDevSecret;
}

export const serverEnv = {
  get appUrl(): string {
    return (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  },
  get isProduction(): boolean {
    return process.env.NODE_ENV === "production";
  },
  get demoMode(): boolean {
    return process.env.DEMO_MODE !== "false";
  },
  get authSecret(): string {
    return getAuthSecret();
  },
  get databasePath(): string {
    return process.env.DATABASE_PATH || "./data/diy-florest.db";
  },
  get razorpayKeyId(): string {
    return process.env.RAZORPAY_KEY_ID?.trim() || "";
  },
  get razorpayKeySecret(): string {
    return process.env.RAZORPAY_KEY_SECRET?.trim() || "";
  },
  get razorpayWebhookSecret(): string {
    return process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || "";
  },
  get isRazorpayLive(): boolean {
    return Boolean(this.razorpayKeyId && this.razorpayKeySecret);
  },
  get shiprocketEmail(): string {
    return process.env.SHIPROCKET_EMAIL?.trim() || "";
  },
  get shiprocketPassword(): string {
    return process.env.SHIPROCKET_PASSWORD?.trim() || "";
  },
  get shiprocketToken(): string {
    return process.env.SHIPROCKET_API_TOKEN?.trim() || "";
  },
  get shiprocketPickupLocation(): string {
    return process.env.SHIPROCKET_PICKUP_LOCATION?.trim() || "Primary";
  },
  get shiprocketPickupPincode(): string {
    return process.env.SHIPROCKET_PICKUP_PINCODE?.trim() || "";
  },
  get isShiprocketLive(): boolean {
    return Boolean(
      this.shiprocketToken || (this.shiprocketEmail && this.shiprocketPassword)
    );
  },
  get whatsappAccessToken(): string {
    return process.env.WHATSAPP_ACCESS_TOKEN?.trim() || "";
  },
  get whatsappPhoneNumberId(): string {
    return process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() || "";
  },
  get isWhatsappApiLive(): boolean {
    return Boolean(this.whatsappAccessToken && this.whatsappPhoneNumberId);
  },
  get hasSupabase(): boolean {
    return Boolean(
      process.env.SUPABASE_URL?.trim() &&
        process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
    );
  },
};

/** Safe public status flags — never exposes any secret values. */
export function getIntegrationStatus() {
  return {
    razorpayConfigured: serverEnv.isRazorpayLive,
    razorpayWebhookConfigured: Boolean(serverEnv.razorpayWebhookSecret),
    razorpayMode: serverEnv.isRazorpayLive
      ? serverEnv.razorpayKeyId.startsWith("rzp_live_")
        ? "live"
        : "test"
      : "demo",
    shiprocketConfigured: serverEnv.isShiprocketLive,
    shiprocketMode: serverEnv.isShiprocketLive ? "live" : "demo",
    whatsappApiConfigured: serverEnv.isWhatsappApiLive,
    supabaseConfigured: serverEnv.hasSupabase,
    demoMode: serverEnv.demoMode,
  };
}
