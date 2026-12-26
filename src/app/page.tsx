import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Flower2,
  Gift,
  HeartHandshake,
  Sparkles,
  Camera,
  Star,
} from "lucide-react";
import { getStoreSettings } from "@/lib/db";
import {
  listCategories,
  queryProducts,
  getApprovedReviews,
} from "@/lib/server/catalog";
import { ProductCard } from "@/components/ProductCard";
import { NewsletterBand } from "@/components/NewsletterBand";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const settings = getStoreSettings();
  const categories = listCategories(false);
  const { products: bestsellers } = queryProducts({ bestseller: true, limit: 4 });
  const { products: newArrivals } = queryProducts({ newArrival: true, limit: 4 });
  const { products: featured } = queryProducts({ featured: true, limit: 4 });
  const reviews = getApprovedReviews(undefined, 6);

  const galleryImages = [
    { src: "/images/bouquet-rose-tulip.jpg", alt: "Dusty rose and ivory tulip pipe cleaner bouquet" },
    { src: "/images/bouquet-mini-daisy.jpg", alt: "Mini chamomile daisy and lavender bouquet" },
    { src: "/images/gift-potted-sunflower.jpg", alt: "Potted handmade sunflower gift" },
    { src: "/images/decor-terracotta-vase.jpg", alt: "Poppy and cosmos stems in terracotta vase" },
    { src: "/images/accessories-charms.jpg", alt: "Floral claw clips and tulip keychains" },
    { src: "/images/custom-gift-box.jpg", alt: "Bespoke lily keepsake gift box" },
  ];

  return (
    <div className="bg-[#FAF7F0]">
      {/* 1. Editorial Luxury Hero Section */}
      <section className="relative overflow-hidden bg-[#F3EDE3] border-b border-[#E5DDD0]">
        <div className="relative min-h-[540px] lg:min-h-[650px] max-w-[1440px] mx-auto flex items-center">
          <img
            src={settings.hero_image || "/images/hero-bouquet.jpg"}
            alt="Handmade DIY Florest chenille pipe cleaner flower bouquet on warm travertine table"
            className="absolute inset-0 w-full h-full object-cover object-center lg:object-right"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#FAF7F0]/94 via-[#FAF7F0]/86 to-[#FAF7F0]/72 lg:bg-gradient-to-r lg:from-[#FAF7F0]/95 lg:via-[#FAF7F0]/68 lg:to-transparent"
          />

          <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
            <div className="max-w-xl space-y-6 animate-fade-up">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.24em] text-[#344E41] font-medium">
                Modern Handmade Botanical Studio · India
              </p>
              <h1 className="font-serif text-5xl sm:text-6xl lg:text-[68px] font-medium text-[#252525] leading-[1.06] tracking-[-0.01em]">
                {settings.hero_heading || "Handmade with Love, Made to Last."}
              </h1>
              <p className="text-[15px] sm:text-base text-[#4A453E] leading-relaxed max-w-lg">
                {settings.hero_subheading ||
                  "Tactile pipe cleaner flower bouquets and bespoke keepsake gifts crafted petal by petal in our studio — designed to bloom gently across every season."}
              </p>
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  href="/shop"
                  className="bg-[#344E41] hover:bg-[#283D33] text-[#FAF7F0] px-8 py-3.5 rounded-full text-sm font-medium tracking-[0.03em] inline-flex items-center gap-2 transition-colors min-h-[48px] shadow-sm"
                >
                  Shop Now
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/custom-order"
                  className="bg-[#FAF7F0]/90 hover:bg-[#FAF7F0] text-[#344E41] border border-[#344E41]/40 px-7 py-3.5 rounded-full text-sm font-medium tracking-[0.03em] transition-colors min-h-[48px] inline-flex items-center"
                >
                  Request Custom Gift
                </Link>
              </div>
              <div className="pt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#5F5A52]">
                <span>• Never wilts or fades</span>
                <span>• Pan-India tracked shipping</span>
                <span>• Made to Order customization</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Explore Collections */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">
              Explore Collections
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] text-[#252525] leading-tight">
              Curated by craft & occasion
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-sm font-medium text-[#344E41] hover:text-[#C77D60] inline-flex items-center gap-1.5 transition-colors"
          >
            View all collections
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/category/${cat.slug}`}
              className="group flex flex-col"
            >
              <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-[#F3EDE3] border border-[#E5DDD0]/80">
                <img
                  src={cat.image_url || "/images/bouquet-rose-tulip.jpg"}
                  alt={cat.name}
                  loading="lazy"
                  className="w-full h-full object-cover img-hover-zoom"
                />
              </div>
              <h3 className="font-serif text-lg sm:text-[19px] text-[#252525] group-hover:text-[#344E41] mt-3 leading-snug">
                {cat.name}
              </h3>
              <span className="text-[11px] text-[#5F5A52] mt-0.5">
                {cat.product_count ?? 0} piece{cat.product_count === 1 ? "" : "s"}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Best Sellers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">
              Studio Favorites
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] text-[#252525] leading-tight">
              Best Sellers
            </h2>
          </div>
          <Link
            href="/shop?sort=popular"
            className="text-sm font-medium text-[#344E41] hover:text-[#C77D60] inline-flex items-center gap-1.5 transition-colors"
          >
            Shop all favorites
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-7">
          {bestsellers.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* 4. Our Handmade Process (Story Split) */}
      <section className="bg-[#F3EDE3] border-y border-[#E5DDD0] my-14 sm:my-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6">
            <div className="rounded-3xl overflow-hidden border border-[#E5DDD0] shadow-[0_24px_60px_-24px_rgba(37,37,37,0.18)] aspect-[4/3]">
              <img
                src="/images/artisan-process.jpg"
                alt="Artisan hands gently shaping a dusty rose chenille pipe cleaner flower petal"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-6 space-y-6">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#344E41] font-medium">
              Our Handmade Process
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[44px] text-[#252525] leading-tight">
              Slowly shaped by hand, stem by velvety stem
            </h2>
            <p className="text-[15px] text-[#4A453E] leading-relaxed">
              Every DIY Florest bouquet begins with high-density chenille stems
              curated in calm, natural tones. No factory molds or plastic petals —
              just patient folding, twisting, floral wrapping, and thoughtful
              finishing so each gift feels unmistakably personal.
            </p>
            <ol className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              {[
                { num: "01", title: "Color Pairing", desc: "Selected palettes inspired by dried botanicals." },
                { num: "02", title: "Hand Sculpting", desc: "Each petal twisted and balanced individually." },
                { num: "03", title: "Keepsake Wrap", desc: "Finished in matte papers, ribbon & your note." },
              ].map((step) => (
                <li
                  key={step.num}
                  className="bg-[#FAF7F0] border border-[#E5DDD0] rounded-2xl p-4 space-y-1.5"
                >
                  <span className="font-serif text-xl text-[#C77D60]">{step.num}</span>
                  <h3 className="text-sm font-semibold text-[#252525]">{step.title}</h3>
                  <p className="text-xs text-[#5F5A52] leading-relaxed">{step.desc}</p>
                </li>
              ))}
            </ol>
            <div className="pt-2">
              <Link
                href="/about"
                className="text-sm font-medium text-[#344E41] hover:text-[#C77D60] inline-flex items-center gap-1.5 border-b border-[#344E41] pb-0.5"
              >
                Read the DIY Florest story
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. New Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">
              Fresh From The Studio
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] text-[#252525] leading-tight">
              New Arrivals
            </h2>
          </div>
          <Link
            href="/shop?sort=newest"
            className="text-sm font-medium text-[#344E41] hover:text-[#C77D60] inline-flex items-center gap-1.5 transition-colors"
          >
            Explore new pieces
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-7">
          {newArrivals.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* 6. Why Choose DIY Florest */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2.5">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">
            Why Choose DIY Florest
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#252525]">
            Thoughtful details in every bouquet
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: Flower2,
              title: "Forever Blooms",
              desc: "Velvet-soft chenille petals keep their warmth and structure for years without watering.",
            },
            {
              icon: Sparkles,
              title: "Made to Order Care",
              desc: "Many designs are handcrafted fresh per order with custom shades and ribbon accents.",
            },
            {
              icon: Gift,
              title: "Gift-Ready Packaging",
              desc: "Thoughtfully wrapped with layered papers and space for a personal note on every order.",
            },
            {
              icon: HeartHandshake,
              title: "Refer & Earn Rewards",
              desc: "Every member receives a unique referral code to share handmade joy and earn commissions.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="bg-[#FAF7F0] border border-[#E5DDD0] rounded-2xl p-6 space-y-3 hover:border-[#A3B18A] transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-[#F3EDE3] text-[#344E41] inline-flex items-center justify-center">
                <item.icon className="w-5 h-5" strokeWidth={1.6} aria-hidden="true" />
              </div>
              <h3 className="font-serif text-2xl text-[#252525]">{item.title}</h3>
              <p className="text-sm text-[#5F5A52] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Featured Handmade Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">
              Handpicked Highlights
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#252525]">
              Featured Creations
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-sm font-medium text-[#344E41] hover:text-[#C77D60] inline-flex items-center gap-1.5"
          >
            Browse full shop
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-7">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* 8. Custom Gift Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="rounded-3xl overflow-hidden bg-[#344E41] text-[#FAF7F0] grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-6 p-8 sm:p-12 lg:p-16 flex flex-col justify-center space-y-5">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#D8A7A7]">
              Bespoke Gifting
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl leading-[1.1]">
              {settings.custom_banner_heading || "Crafted Around Your Story"}
            </h2>
            <p className="text-sm sm:text-base text-[#FAF7F0]/80 leading-relaxed max-w-md">
              {settings.custom_banner_text ||
                "Planning an anniversary, birthday, or intimate celebration? Request custom colors, favorite blooms, and a handwritten cotton card."}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/custom-order"
                className="bg-[#FAF7F0] text-[#344E41] hover:bg-[#F3EDE3] px-7 py-3.5 rounded-full text-sm font-medium inline-flex items-center gap-2 min-h-[48px] transition-colors"
              >
                Start a Custom Order
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                href="/account/register"
                className="border border-[#FAF7F0]/35 text-[#FAF7F0] hover:bg-[#FAF7F0]/10 px-6 py-3.5 rounded-full text-sm font-medium min-h-[48px] inline-flex items-center transition-colors"
              >
                Join Refer & Earn
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 min-h-[320px] relative">
            <img
              src="/images/custom-gift-box.jpg"
              alt="Open linen keepsake box with bespoke handmade pink pipe cleaner lily bouquet"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 9. Customer Testimonials (STRICTLY GENUINE DB REVIEWS ONLY — NO FABRICATION) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">
            Community Words
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#252525]">
            Customer Reviews
          </h2>
        </div>

        {reviews.length === 0 ? (
          <div className="bg-[#F3EDE3]/70 border border-[#E5DDD0] rounded-3xl p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-3">
            <p className="font-serif text-2xl text-[#252525]">
              Honest reviews only, straight from real recipients
            </p>
            <p className="text-sm text-[#5F5A52] leading-relaxed">
              DIY Florest never publishes fabricated testimonials. Verified customer
              reviews appear here automatically after orders are received and reviewed
              by our studio team.
            </p>
            <div className="pt-2">
              <Link
                href="/shop"
                className="text-sm font-medium text-[#344E41] border-b border-[#344E41] pb-0.5 hover:text-[#C77D60] hover:border-[#C77D60]"
              >
                Explore our collection
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.map((rev) => (
              <article
                key={rev.id}
                className="bg-white border border-[#E5DDD0] rounded-2xl p-6 space-y-3"
              >
                <div className="flex items-center gap-0.5 text-[#C77D60]" aria-label={`${rev.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className="w-4 h-4"
                      fill={i < rev.rating ? "#C77D60" : "none"}
                    />
                  ))}
                </div>
                {rev.title && (
                  <h3 className="font-serif text-xl text-[#252525]">{rev.title}</h3>
                )}
                <p className="text-sm text-[#4A453E] leading-relaxed">{rev.comment}</p>
                <div className="pt-2 border-t border-[#F3EDE3] flex items-center justify-between text-xs text-[#5F5A52]">
                  <span>
                    {rev.author_name}
                    {rev.is_verified_purchase ? " · Verified Buyer" : ""}
                  </span>
                  <span>{formatDate(rev.created_at)}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 10. Instagram Studio Gallery */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="space-y-1.5">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52] inline-flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              {settings.instagram_handle || "@diyflorest"}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#252525]">
              From the Studio Table
            </h2>
          </div>
          {settings.instagram_url ? (
            <a
              href={settings.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-[#344E41] hover:text-[#C77D60]"
            >
              Follow on Instagram →
            </a>
          ) : (
            <Link
              href="/shop"
              className="text-sm font-medium text-[#344E41] hover:text-[#C77D60]"
            >
              Explore full gallery →
            </Link>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {galleryImages.map((img, i) => (
            <Link
              key={i}
              href="/shop"
              className="group aspect-square rounded-xl overflow-hidden bg-[#F3EDE3]"
            >
              <img
                src={img.src}
                alt={img.alt}
                loading="lazy"
                className="w-full h-full object-cover img-hover-zoom"
              />
            </Link>
          ))}
        </div>
      </section>

      {/* 11. Newsletter Band */}
      <NewsletterBand />
    </div>
  );
}
