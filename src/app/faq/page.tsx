import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description: "Answers about handmade pipe cleaner flowers, pan-India shipping, custom orders, and referrals at DIY Florest.",
};

export default function FaqPage() {
  const db = getDb();
  const faqs = db
    .prepare("SELECT id, category, question, answer FROM faqs WHERE is_active = 1 ORDER BY sort_order ASC")
    .all() as Array<{ id: string; category: string; question: string; answer: string }>;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-10">
      <div className="text-center space-y-3">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">Help Center</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#252525]">
          Frequently Asked Questions
        </h1>
        <p className="text-sm sm:text-base text-[#5F5A52]">
          Everything you need to know about our handmade pipe-cleaner blooms, shipping, and rewards.
        </p>
      </div>

      <div className="divide-y divide-[#E5DDD0] border-y border-[#E5DDD0] bg-white rounded-3xl overflow-hidden border">
        {faqs.map((f) => (
          <div key={f.id} className="p-6 sm:p-7 space-y-2">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#C77D60] font-medium">
              {f.category}
            </p>
            <h2 className="font-serif text-2xl text-[#252525]">{f.question}</h2>
            <p className="text-sm text-[#4A453E] leading-relaxed">{f.answer}</p>
          </div>
        ))}
      </div>

      <div className="text-center pt-4">
        <p className="text-sm text-[#5F5A52] mb-3">Still have a question for our studio?</p>
        <Link href="/contact" className="inline-block bg-[#344E41] text-[#FAF7F0] px-7 py-3 rounded-full text-sm font-medium">
          Contact Us
        </Link>
      </div>
    </div>
  );
}
