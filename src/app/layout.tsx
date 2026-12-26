import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getStoreSettings } from "@/lib/db";
import { listCategories } from "@/lib/server/catalog";
import { AppProvider } from "@/components/AppProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { WhatsappButton } from "@/components/WhatsappButton";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "DIY Florest — Handmade Pipe Cleaner Flowers & Creative Gifts",
    template: "%s | DIY Florest",
  },
  description:
    "Handmade pipe cleaner flower bouquets, mini bouquets, botanical decor, accessories, and custom keepsake gifts crafted with love in India. Pan-India tracked shipping.",
  keywords: [
    "DIY Florest",
    "pipe cleaner flowers India",
    "handmade flower bouquet",
    "chenille flower gifts",
    "forever flowers India",
    "custom handmade gifts",
  ],
  openGraph: {
    title: "DIY Florest — Handmade with Love, Made to Last",
    description:
      "Modern Indian luxury handmade pipe cleaner flower bouquets, keepsake boxes, and creative gifts.",
    type: "website",
    locale: "en_IN",
    siteName: "DIY Florest",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = getStoreSettings();
  const categories = listCategories(false);

  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${plusJakarta.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-[#FAF7F0] text-[#252525] antialiased">
        <AppProvider>
          <a
            href="#main-content"
            className="visually-hidden focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-[#344E41] focus:text-[#FAF7F0] focus:px-4 focus:py-2 focus:rounded-full"
          >
            Skip to main content
          </a>
          <SiteHeader
            announcementEnabled={settings.announcement_enabled === "true"}
            announcementText={settings.announcement_text || ""}
            categories={categories.map((c) => ({ name: c.name, slug: c.slug }))}
          />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <SiteFooter settings={settings} categories={categories} />
          <WhatsappButton
            whatsappNumber={settings.whatsapp_number || ""}
            defaultMessage={settings.whatsapp_default_message || ""}
          />
        </AppProvider>
      </body>
    </html>
  );
}
