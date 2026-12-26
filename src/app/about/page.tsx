import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "About Us — Our Handmade Story",
  description:
    "Discover the story behind DIY Florest — handmade pipe cleaner crafts and creative forever gifts crafted with care in India.",
};

export default function AboutPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-16">
      <div className="max-w-3xl space-y-5">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#344E41] font-medium">
          Our Story
        </p>
        <h1 className="font-serif text-4xl sm:text-6xl text-[#252525] leading-[1.08]">
          Crafted by hand, kept for the seasons ahead
        </h1>
        <p className="text-base sm:text-lg text-[#4A453E] leading-relaxed">
          DIY Florest began with a simple idea: gifts should feel personal,
          tactile, and unhurried — and flowers should stay beside the memories
          they celebrate long after a weekend passes.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 rounded-3xl overflow-hidden border border-[#E5DDD0] aspect-[4/3]">
          <img
            src="/images/artisan-process.jpg"
            alt="Artisan crafting dusty rose chenille flowers by hand"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-5 space-y-5 text-sm sm:text-[15px] text-[#4A453E] leading-relaxed">
          <h2 className="font-serif text-3xl text-[#252525]">
            Every petal carries quiet attention
          </h2>
          <p>
            Unlike mass-produced faux stems, each DIY Florest bloom is shaped
            individually from dense, velvet-soft chenille pipe cleaners. We twist,
            layer, and balance every tulip, peony, lily, daisy, and eucalyptus leaf
            in muted tones inspired by modern Indian minimalism.
          </p>
          <p>
            Whether you are gifting a petite daisy bundle, a statement keepsake
            box, or a custom color bouquet for a milestone occasion, your order is
            wrapped in matte papers, tied with satin ribbon, and packaged with care
            for pan-India delivery.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              href="/shop"
              className="bg-[#344E41] text-[#FAF7F0] px-7 py-3 rounded-full text-sm font-medium inline-flex items-center gap-2"
            >
              Explore Shop
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/custom-order"
              className="border border-[#344E41] text-[#344E41] px-6 py-3 rounded-full text-sm font-medium"
            >
              Custom Orders
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            title: "Tactile Honesty",
            desc: "We celebrate real handmade variation — subtle curves and velvety textures that prove human hands made your gift.",
          },
          {
            title: "Made to Order",
            desc: "Many bouquets are crafted only after you order, letting us minimize waste and tailor colors or notes to your occasion.",
          },
          {
            title: "Community Rewards",
            desc: "Through our Refer & Earn program, customers share handmade gifts with friends and earn transparent commissions.",
          },
        ].map((v) => (
          <div key={v.title} className="bg-[#F3EDE3]/80 border border-[#E5DDD0] rounded-3xl p-7 space-y-2.5">
            <h3 className="font-serif text-2xl text-[#252525]">{v.title}</h3>
            <p className="text-sm text-[#5F5A52] leading-relaxed">{v.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
