"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Upload, CheckCircle2, Sparkles } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function CustomOrderPage() {
  const { user, showToast } = useApp();
  const [customerName, setCustomerName] = useState(user?.name || "");
  const [customerEmail, setCustomerEmail] = useState(user?.email || "");
  const [customerPhone, setCustomerPhone] = useState(user?.phone || "");
  const [productType, setProductType] = useState("Custom Flower Bouquet");
  const [preferredColors, setPreferredColors] = useState("");
  const [approximateSize, setApproximateSize] = useState("Medium (9–12 stems)");
  const [budgetRange, setBudgetRange] = useState("₹1,000 – ₹1,800");
  const [neededByDate, setNeededByDate] = useState("");
  const [personalizationDetails, setPersonalizationDetails] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.set("customerName", customerName || user?.name || "");
      fd.set("customerEmail", customerEmail || user?.email || "");
      fd.set("customerPhone", customerPhone || user?.phone || "");
      fd.set("productType", productType);
      fd.set("preferredColors", preferredColors);
      fd.set("approximateSize", approximateSize);
      fd.set("budgetRange", budgetRange);
      fd.set("neededByDate", neededByDate);
      fd.set("personalizationDetails", personalizationDetails);
      files.slice(0, 4).forEach((f) => fd.append("referenceImages", f));

      const res = await fetch("/api/custom-orders", { method: "POST", body: fd });
      const data = (await res.json()) as { id?: string; message?: string; error?: string };
      if (!res.ok) {
        showToast(data.error || "Please check all required fields.", "error");
        return;
      }
      setSubmittedId(data.id || "submitted");
      showToast("Custom order request received!");
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedId) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <CheckCircle2 className="w-12 h-12 text-[#344E41] mx-auto" strokeWidth={1.6} />
        <h1 className="font-serif text-4xl text-[#252525]">Request Received</h1>
        <p className="text-sm text-[#5F5A52] leading-relaxed">
          Thank you! Your custom request (Ref: <strong>{submittedId}</strong>) has been
          saved in our studio queue. Our team will review your palette, reference photos,
          and timeline and share a tailored quote.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link href="/shop" className="bg-[#344E41] text-[#FAF7F0] px-7 py-3 rounded-full text-sm font-medium">
            Browse Ready Designs
          </Link>
          <button
            type="button"
            onClick={() => setSubmittedId(null)}
            className="border border-[#344E41] text-[#344E41] px-6 py-3 rounded-full text-sm font-medium"
          >
            Submit Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div className="lg:col-span-5 space-y-6">
        <div className="space-y-3">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#344E41] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Bespoke Commission Studio
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#252525] leading-tight">
            Request a Custom Handmade Gift
          </h1>
          <p className="text-sm sm:text-[15px] text-[#5F5A52] leading-relaxed">
            Tell us the flower types, colors, approximate size, budget, and any
            reference inspiration. We craft custom bouquets, anniversary keepsake
            boxes, bulk wedding favors, and personalized decor.
          </p>
        </div>
        <div className="rounded-3xl overflow-hidden border border-[#E5DDD0] aspect-[3/4]">
          <img
            src="/images/custom-gift-box.jpg"
            alt="Bespoke ivory linen keepsake box with custom handmade pipe cleaner lilies"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-white border border-[#E5DDD0] rounded-3xl p-6 sm:p-9 space-y-5 shadow-sm"
      >
        <h2 className="font-serif text-2xl text-[#252525]">Your Custom Brief</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="cu-name" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
              Full Name *
            </label>
            <input id="cu-name" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]" />
          </div>
          <div>
            <label htmlFor="cu-email" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
              Email Address *
            </label>
            <input id="cu-email" type="email" required value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]" />
          </div>
          <div>
            <label htmlFor="cu-phone" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
              Mobile / WhatsApp *
            </label>
            <input id="cu-phone" type="tel" required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="10-digit number" className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]" />
          </div>

          <div>
            <label htmlFor="cu-type" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
              Handmade Product Type *
            </label>
            <select id="cu-type" value={productType} onChange={(e) => setProductType(e.target.value)} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]">
              <option>Custom Flower Bouquet</option>
              <option>Mini Bouquet / Event Favors</option>
              <option>Potted Flower Arrangement</option>
              <option>Framed Botanical Shadow Box</option>
              <option>Custom Linen Keepsake Box</option>
              <option>Hair Accessories & Bag Charms</option>
              <option>Decorative Wreath / Home Decor</option>
            </select>
          </div>
          <div>
            <label htmlFor="cu-size" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
              Approximate Size
            </label>
            <select id="cu-size" value={approximateSize} onChange={(e) => setApproximateSize(e.target.value)} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]">
              <option>Petite (3–5 stems)</option>
              <option>Medium (9–12 stems)</option>
              <option>Grand (15–20 stems)</option>
              <option>Bulk Set (10+ favors)</option>
              <option>Not sure — advise me</option>
            </select>
          </div>

          <div>
            <label htmlFor="cu-colors" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
              Preferred Colors *
            </label>
            <input id="cu-colors" required value={preferredColors} onChange={(e) => setPreferredColors(e.target.value)} placeholder="e.g. Dusty rose, cream ivory & sage" className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]" />
          </div>
          <div>
            <label htmlFor="cu-budget" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
              Estimated Budget (INR)
            </label>
            <select id="cu-budget" value={budgetRange} onChange={(e) => setBudgetRange(e.target.value)} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]">
              <option>Under ₹800</option>
              <option>₹1,000 – ₹1,800</option>
              <option>₹1,800 – ₹3,000</option>
              <option>₹3,000 – ₹5,000</option>
              <option>₹5,000+ (Bulk / Grand Gift)</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="cu-date" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
              Needed By Date (Optional)
            </label>
            <input id="cu-date" type="date" value={neededByDate} onChange={(e) => setNeededByDate(e.target.value)} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]" />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="cu-details" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
              Personalization Details & Occasion *
            </label>
            <textarea
              id="cu-details"
              required
              rows={4}
              value={personalizationDetails}
              onChange={(e) => setPersonalizationDetails(e.target.value)}
              placeholder="Share favorite flowers, wrapping style, handwritten note card text, or event details..."
              className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="cu-images" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1.5">
              Reference Images (Optional, up to 4 JPG/PNG/WebP, max 5MB each)
            </label>
            <label
              htmlFor="cu-images"
              className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-[#D8CEC0] bg-[#FAF7F0] rounded-2xl p-6 text-center cursor-pointer hover:border-[#344E41] transition-colors"
            >
              <Upload className="w-6 h-6 text-[#344E41]" aria-hidden="true" />
              <span className="text-sm text-[#4A453E]">
                {files.length > 0
                  ? `${files.length} image${files.length === 1 ? "" : "s"} selected`
                  : "Click to upload color inspiration or reference sketches"}
              </span>
              <input
                id="cu-images"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="visually-hidden"
                onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 4))}
              />
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-[#344E41] hover:bg-[#283D33] text-[#FAF7F0] py-4 rounded-full text-sm font-medium min-h-[50px] transition-colors"
        >
          {submitting ? "Sending request..." : "Submit Custom Order Request"}
        </button>
      </form>
    </div>
  );
}
