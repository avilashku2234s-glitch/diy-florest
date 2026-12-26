import "server-only";
import { serverEnv } from "./env";

export async function sendWhatsappOrderNotification(params: {
  recipientPhone: string;
  orderNumber: string;
  statusLabel: string;
}): Promise<{ sent: boolean; mode: "live" | "unconfigured" }> {
  if (!serverEnv.isWhatsappApiLive) {
    return { sent: false, mode: "unconfigured" };
  }
  const digits = params.recipientPhone.replace(/\D/g, "");
  const to = digits.length === 10 ? `91${digits}` : digits;
  if (to.length < 11) return { sent: false, mode: "live" };

  try {
    const res = await fetch(
      `https://graph.facebook.com/v20.0/${serverEnv.whatsappPhoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${serverEnv.whatsappAccessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to,
          type: "text",
          text: {
            body: `DIY Florest Update: Your order ${params.orderNumber} is now "${params.statusLabel}". Thank you for supporting handmade art!`,
          },
        }),
      }
    );
    return { sent: res.ok, mode: "live" };
  } catch {
    return { sent: false, mode: "live" };
  }
}
