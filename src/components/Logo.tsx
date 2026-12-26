"use client";

import React from "react";

export function BrandLogo({
  className = "",
  variant = "dark",
}: {
  className?: string;
  variant?: "dark" | "light";
}) {
  const stroke = variant === "light" ? "#FAF7F0" : "#344E41";
  const accent = variant === "light" ? "#D8A7A7" : "#C77D60";
  const textColor = variant === "light" ? "text-[#FAF7F0]" : "text-[#252525]";
  const subColor = variant === "light" ? "text-[#FAF7F0]/75" : "text-[#5F5A52]";

  return (
    <span className={`inline-flex items-center gap-2 sm:gap-2.5 select-none ${className}`}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 w-7 h-7 sm:w-8 sm:h-8"
      >
        {/* Minimal botanical bloom monogram inspired by twisted pipe-cleaner stems */}
        <circle cx="20" cy="20" r="18.5" stroke={stroke} strokeOpacity="0.28" strokeWidth="1" />
        <path
          d="M20 32V16"
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M20 26C15.5 25.5 13 22 13 19C16.5 19.5 19.5 22 20 26Z"
          stroke={stroke}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M20 24C24.2 23.5 26.8 20.5 27 17.5C23.5 18 20.7 20.5 20 24Z"
          stroke={stroke}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M20 16.5C17.2 14.2 16.8 10 20 7.5C23.2 10 22.8 14.2 20 16.5Z"
          stroke={accent}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M20 16.5C16.8 16.2 13.5 14 13.8 10.5C16.8 10.8 19.2 13.5 20 16.5Z"
          stroke={accent}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M20 16.5C23.2 16.2 26.5 14 26.2 10.5C23.2 10.8 20.8 13.5 20 16.5Z"
          stroke={accent}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={`font-serif text-[19px] sm:text-[23px] font-semibold tracking-[0.04em] whitespace-nowrap ${textColor}`}
        >
          DIY Florest
        </span>
        <span
          className={`hidden sm:block text-[9px] uppercase tracking-[0.22em] mt-0.5 ${subColor}`}
        >
          Handmade Studio
        </span>
      </span>
    </span>
  );
}
