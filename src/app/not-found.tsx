import React from "react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-4 py-28 text-center space-y-5">
      <p className="text-xs uppercase tracking-[0.24em] text-[#C77D60]">404 · Page Not Found</p>
      <h1 className="font-serif text-5xl text-[#252525]">This stem wandered away</h1>
      <p className="text-sm sm:text-base text-[#5F5A52]">
        The page you are looking for does not exist or may have been moved.
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <Link href="/" className="bg-[#344E41] text-[#FAF7F0] px-7 py-3 rounded-full text-sm font-medium">
          Back to Home
        </Link>
        <Link href="/shop" className="border border-[#344E41] text-[#344E41] px-7 py-3 rounded-full text-sm font-medium">
          Shop Collection
        </Link>
      </div>
    </div>
  );
}
