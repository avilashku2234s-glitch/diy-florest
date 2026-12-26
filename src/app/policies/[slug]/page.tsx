import React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

const POLICIES: Record<
  string,
  { title: string; subtitle: string; sections: Array<{ heading: string; body: string }> }
> = {
  shipping: {
    title: "Shipping Policy",
    subtitle: "Pan-India tracked delivery crafted around handmade lead times.",
    sections: [
      {
        heading: "Processing & Handmade Lead Time",
        body: "Ready-to-ship items usually dispatch within 1–2 working days. Made to Order bouquets, custom arrangements, and linen keepsake boxes require 3–6 working days of careful crafting before dispatch. Exact lead times appear on each product page.",
      },
      {
        heading: "Delivery Estimates & Fees",
        body: "We ship across India via tracked courier partners. Standard shipping fees and free-shipping thresholds are configurable by the store owner and calculated automatically at checkout based on your 6-digit Indian PIN code.",
      },
      {
        heading: "Protective Packaging",
        body: "Every bouquet is cushioned inside rigid packaging so chenille petals stay sculpted during transit. If a stem shifts slightly, gently reshape it by hand.",
      },
    ],
  },
  returns: {
    title: "Return & Refund Policy",
    subtitle: "Transparent guidelines tailored to handmade & personalized crafts.",
    sections: [
      {
        heading: "Damaged or Incorrect Orders",
        body: "Because our creations are handcrafted individually, we accept return or replacement claims for items that arrive damaged in transit or differ significantly from your order. Please share an unboxing photo within 48 hours of delivery via our Contact page.",
      },
      {
        heading: "Personalized & Custom Orders",
        body: "Custom-colored bouquets, personalized gift boxes, and made-to-order arrangements cannot be cancelled once crafting has begun, unless they arrive damaged or defective.",
      },
      {
        heading: "Refund Processing & Referral Commissions",
        body: "Approved refunds are returned to the original payment method (via Razorpay once configured) or bank/UPI for COD orders. Any associated pending referral commission is automatically reversed when an order is cancelled or refunded.",
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    subtitle: "How DIY Florest protects your account, address, and payout information.",
    sections: [
      {
        heading: "Information We Collect",
        body: "We collect only the details necessary to fulfill orders and operate your account: name, email, phone number, delivery address, custom order notes, and optional referral payout details.",
      },
      {
        heading: "Payment & Credential Security",
        body: "DIY Florest never stores raw credit/debit card numbers, CVVs, UPI PINs, or banking passwords. Online payments are processed via Razorpay when configured, using server-side signature verification.",
      },
      {
        heading: "Referral Privacy",
        body: "Referrers only see privacy-masked customer labels and order reward summaries — never your full email address, phone number, or shipping address.",
      },
    ],
  },
  terms: {
    title: "Terms & Conditions",
    subtitle: "Template store terms — business owner should review legal details before launch.",
    sections: [
      {
        heading: "Handmade Variations",
        body: "Every DIY Florest bloom is shaped by hand. Slight natural variations in petal curl, spacing, or ribbon sheen are part of authentic artisan craftsmanship.",
      },
      {
        heading: "Pricing & Taxes",
        body: "All prices are listed in Indian Rupees (INR / ₹). Tax settings (such as GST) and business entity details remain configurable in Admin → Store Settings. Please consult a qualified legal/tax advisor to add your verified GSTIN and registered business address before live launch.",
      },
      {
        heading: "Referral Program Conduct",
        body: "Self-referrals, duplicate accounts, and automated abuse are prohibited. Commissions are earned strictly on verified, delivered, non-refunded eligible purchases and remain subject to the configured holding period.",
      },
    ],
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = POLICIES[slug];
  return p ? { title: p.title } : { title: "Policy Not Found" };
}

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const policy = POLICIES[slug];
  if (!policy) notFound();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-8">
      <div className="space-y-3 border-b border-[#E5DDD0] pb-6">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">
          DIY Florest Policies
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#252525]">{policy.title}</h1>
        <p className="text-sm text-[#5F5A52]">{policy.subtitle}</p>
      </div>

      <div className="space-y-7">
        {policy.sections.map((s) => (
          <section key={s.heading} className="space-y-2">
            <h2 className="font-serif text-2xl text-[#252525]">{s.heading}</h2>
            <p className="text-sm sm:text-[15px] text-[#4A453E] leading-relaxed">{s.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
