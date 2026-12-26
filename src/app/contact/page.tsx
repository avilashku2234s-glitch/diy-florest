"use client";

import React, { useState } from "react";
import { Mail, MessageCircle, MapPin, Clock, CheckCircle2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function ContactPage() {
  const { showToast } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("Product Enquiry");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast(data.error || "Please complete all fields.", "error");
        return;
      }
      setSent(true);
      showToast("Message sent to DIY Florest.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div className="lg:col-span-5 space-y-6">
        <div className="space-y-3">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#5F5A52]">Get in Touch</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#252525] leading-tight">
            We would love to hear from you
          </h1>
          <p className="text-sm sm:text-[15px] text-[#5F5A52] leading-relaxed">
            Questions about custom palettes, bulk favors, delivery timelines, or an
            existing order? Send us a note and our studio will reply warmly.
          </p>
        </div>

        <div className="bg-[#F3EDE3]/80 border border-[#E5DDD0] rounded-3xl p-6 space-y-4 text-sm text-[#4A453E]">
          <div className="flex items-start gap-3">
            <Mail className="w-5 h-5 text-[#344E41] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-medium text-[#252525]">Email</p>
              <p className="text-[#5F5A52]">Configurable in Admin → Settings (placeholder: hello@diyflorest.example)</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MessageCircle className="w-5 h-5 text-[#344E41] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-medium text-[#252525]">WhatsApp Support</p>
              <p className="text-[#5F5A52]">Add your business WhatsApp number in Admin → Store Settings to activate direct chat links.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-[#344E41] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-medium text-[#252525]">Studio Address</p>
              <p className="text-[#5F5A52]">[Add your verified studio address in Admin → Store Settings]</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-[#344E41] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-medium text-[#252525]">Studio Hours</p>
              <p className="text-[#5F5A52]">Mon – Sat · 10:00 AM – 6:30 PM IST (configurable)</p>
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7">
        {sent ? (
          <div className="bg-white border border-[#E5DDD0] rounded-3xl p-10 text-center space-y-4">
            <CheckCircle2 className="w-11 h-11 text-[#344E41] mx-auto" />
            <h2 className="font-serif text-3xl text-[#252525]">Message Received</h2>
            <p className="text-sm text-[#5F5A52]">
              Thank you for contacting DIY Florest. Your inquiry has been saved for our team.
            </p>
            <button type="button" onClick={() => setSent(false)} className="border border-[#344E41] text-[#344E41] px-6 py-2.5 rounded-full text-sm font-medium">
              Send Another Message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white border border-[#E5DDD0] rounded-3xl p-6 sm:p-9 space-y-4 shadow-sm">
            <h2 className="font-serif text-2xl text-[#252525]">Send a Message</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ct-name" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">Full Name *</label>
                <input id="ct-name" required value={name} onChange={(e) => setName(e.target.value)} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]" />
              </div>
              <div>
                <label htmlFor="ct-email" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">Email Address *</label>
                <input id="ct-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]" />
              </div>
              <div>
                <label htmlFor="ct-phone" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">Phone (Optional)</label>
                <input id="ct-phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]" />
              </div>
              <div>
                <label htmlFor="ct-subject" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">Topic *</label>
                <select id="ct-subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm min-h-[46px]">
                  <option>Product Enquiry</option>
                  <option>Custom / Bulk Order</option>
                  <option>Delivery & Tracking</option>
                  <option>Referral Program Question</option>
                  <option>Other</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="ct-message" className="text-xs uppercase tracking-wider text-[#5F5A52] block mb-1">Message *</label>
                <textarea id="ct-message" required minLength={10} rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full bg-[#FAF7F0] border border-[#D8CEC0] rounded-xl px-4 py-3 text-sm" />
              </div>
            </div>
            <button type="submit" disabled={busy} className="w-full bg-[#344E41] hover:bg-[#283D33] text-[#FAF7F0] py-3.5 rounded-full text-sm font-medium min-h-[48px]">
              {busy ? "Sending..." : "Send Message"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
