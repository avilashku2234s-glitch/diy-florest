"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { buildWhatsappUrl } from "@/lib/utils";

export function WhatsappButton({
  whatsappNumber,
  defaultMessage,
}: {
  whatsappNumber: string;
  defaultMessage: string;
}) {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;

  const url = buildWhatsappUrl(
    whatsappNumber,
    defaultMessage || "Hi DIY Florest! I would like to enquire about handmade flowers."
  );

  // If WhatsApp number isn't configured yet, gracefully guide users to Contact / Custom Order
  if (!url) {
    return (
      <Link
        href="/contact"
        aria-label="Enquire with DIY Florest"
        title="Contact DIY Florest (Configure WhatsApp number in Admin Settings)"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 bg-[#344E41] text-[#FAF7F0] px-4 py-3 rounded-full shadow-lg hover:bg-[#283D33] transition-all hover:scale-[1.03] text-sm font-medium border border-[#FAF7F0]/20"
      >
        <MessageCircle className="w-4 h-4 text-[#A3B18A]" aria-hidden="true" />
        <span className="hidden sm:inline">Enquire</span>
      </Link>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with DIY Florest on WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 bg-[#344E41] text-[#FAF7F0] px-4 py-3 rounded-full shadow-lg hover:bg-[#283D33] transition-all hover:scale-[1.03] text-sm font-medium border border-[#FAF7F0]/20"
    >
      <MessageCircle className="w-4 h-4 text-[#A3B18A]" aria-hidden="true" />
      <span className="hidden sm:inline">WhatsApp Us</span>
    </a>
  );
}
