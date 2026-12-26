"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  User,
  Heart,
  ShoppingBag,
  Menu,
  X,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";
import { BrandLogo } from "./Logo";
import { useApp } from "./AppProvider";

export function SiteHeader({
  announcementEnabled,
  announcementText,
  categories,
}: {
  announcementEnabled: boolean;
  announcementText: string;
  categories: Array<{ name: string; slug: string }>;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, cart, wishlistIds } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setShopOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [searchOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setSearchOpen(false);
        setShopOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) return;
    setSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  // Hide storefront chrome on admin routes so admin has its own focused shell
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-50 w-full">
      {announcementEnabled && announcementText && (
        <div className="bg-[#344E41] text-[#FAF7F0] text-center text-[11px] sm:text-xs tracking-[0.06em] py-2 px-4">
          <span>{announcementText}</span>
        </div>
      )}

      <div
        className={`w-full transition-all duration-300 border-b ${
          scrolled
            ? "bg-[#FAF7F0]/95 backdrop-blur-md border-[#E5DDD0] shadow-[0_8px_24px_-18px_rgba(37,37,37,0.2)]"
            : "bg-[#FAF7F0] border-[#E5DDD0]/80"
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-[68px] sm:h-[72px] flex items-center justify-between gap-2 sm:gap-4">
          {/* Mobile menu button */}
          <div className="flex items-center lg:hidden shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              className="p-2 -ml-1 text-[#252525] hover:text-[#344E41] rounded-full min-w-[40px] min-h-[40px] inline-flex items-center justify-center"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          {/* Brand Logo */}
          <Link
            href="/"
            className="shrink-0 focus-visible:outline-[#344E41] rounded-md"
            aria-label="DIY Florest Home"
          >
            <BrandLogo />
          </Link>

          {/* Desktop semantic primary navigation */}
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-7">
            <Link
              href="/"
              aria-current={pathname === "/" ? "page" : undefined}
              className={`text-sm tracking-[0.02em] transition-colors py-1 border-b ${
                pathname === "/"
                  ? "text-[#344E41] font-medium border-[#344E41]"
                  : "text-[#252525] border-transparent hover:text-[#344E41]"
              }`}
            >
              Home
            </Link>

            <div
              className="relative"
              onMouseEnter={() => setShopOpen(true)}
              onMouseLeave={() => setShopOpen(false)}
            >
              <button
                type="button"
                aria-expanded={shopOpen}
                aria-controls="header-collections-menu"
                onClick={() => setShopOpen((o) => !o)}
                className={`inline-flex items-center gap-1 text-sm tracking-[0.02em] py-1 border-b transition-colors ${
                  pathname?.startsWith("/shop") || pathname?.startsWith("/category")
                    ? "text-[#344E41] font-medium border-[#344E41]"
                    : "text-[#252525] border-transparent hover:text-[#344E41]"
                }`}
              >
                Shop
                <ChevronDown className="w-3.5 h-3.5 opacity-75" aria-hidden="true" />
              </button>

              {shopOpen && (
                <div
                  id="header-collections-menu"
                  className="absolute left-0 top-full pt-2 w-60 z-50"
                >
                  <div className="bg-[#FAF7F0] border border-[#E5DDD0] rounded-xl shadow-[0_18px_40px_-14px_rgba(37,37,37,0.18)] p-2">
                    <Link
                      href="/shop"
                      className="block px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#344E41] hover:bg-[#F3EDE3] transition-colors"
                    >
                      All Handmade Pieces
                    </Link>
                    <div className="my-1 border-t border-[#E5DDD0]" />
                    {categories.map((cat) => (
                      <Link
                        key={cat.slug}
                        href={`/category/${cat.slug}`}
                        className="block px-3.5 py-2 rounded-lg text-sm text-[#252525] hover:bg-[#F3EDE3] hover:text-[#344E41] transition-colors"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/custom-order"
              aria-current={pathname === "/custom-order" ? "page" : undefined}
              className={`text-sm tracking-[0.02em] transition-colors py-1 border-b ${
                pathname === "/custom-order"
                  ? "text-[#344E41] font-medium border-[#344E41]"
                  : "text-[#252525] border-transparent hover:text-[#344E41]"
              }`}
            >
              Custom Orders
            </Link>

            <Link
              href="/about"
              aria-current={pathname === "/about" ? "page" : undefined}
              className={`text-sm tracking-[0.02em] transition-colors py-1 border-b ${
                pathname === "/about"
                  ? "text-[#344E41] font-medium border-[#344E41]"
                  : "text-[#252525] border-transparent hover:text-[#344E41]"
              }`}
            >
              Our Story
            </Link>

            <Link
              href="/track-order"
              aria-current={pathname === "/track-order" ? "page" : undefined}
              className={`text-sm tracking-[0.02em] transition-colors py-1 border-b ${
                pathname === "/track-order"
                  ? "text-[#344E41] font-medium border-[#344E41]"
                  : "text-[#252525] border-transparent hover:text-[#344E41]"
              }`}
            >
              Track Order
            </Link>

            <Link
              href="/contact"
              aria-current={pathname === "/contact" ? "page" : undefined}
              className={`text-sm tracking-[0.02em] transition-colors py-1 border-b ${
                pathname === "/contact"
                  ? "text-[#344E41] font-medium border-[#344E41]"
                  : "text-[#252525] border-transparent hover:text-[#344E41]"
              }`}
            >
              Contact
            </Link>
          </nav>

          {/* Header actions (keep Search & Shopping Bag always visible on 390px mobile) */}
          <div className="flex items-center gap-0.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((o) => !o)}
              aria-label="Search products"
              aria-expanded={searchOpen}
              className="p-2 text-[#252525] hover:text-[#344E41] hover:bg-[#F3EDE3] rounded-full transition-colors min-w-[40px] min-h-[40px] inline-flex items-center justify-center"
            >
              <Search className="w-[19px] h-[19px]" strokeWidth={1.6} />
            </button>

            <Link
              href={user ? "/account" : "/account/login"}
              aria-label={user ? "My account" : "Sign in"}
              className="hidden sm:inline-flex p-2 text-[#252525] hover:text-[#344E41] hover:bg-[#F3EDE3] rounded-full transition-colors min-w-[40px] min-h-[40px] items-center justify-center"
            >
              <User className="w-[19px] h-[19px]" strokeWidth={1.6} />
            </Link>

            {user?.role === "admin" && (
              <Link
                href="/admin"
                aria-label="Admin dashboard"
                title="Admin Dashboard"
                className="hidden sm:inline-flex p-2 text-[#344E41] hover:bg-[#F3EDE3] rounded-full transition-colors min-w-[40px] min-h-[40px] items-center justify-center"
              >
                <ShieldCheck className="w-[19px] h-[19px]" strokeWidth={1.7} />
              </Link>
            )}

            <Link
              href="/wishlist"
              aria-label={`Wishlist (${wishlistIds.length} items)`}
              className="hidden sm:inline-flex relative p-2 text-[#252525] hover:text-[#344E41] hover:bg-[#F3EDE3] rounded-full transition-colors min-w-[40px] min-h-[40px] items-center justify-center"
            >
              <Heart className="w-[19px] h-[19px]" strokeWidth={1.6} />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1 right-1 bg-[#C77D60] text-[#FAF7F0] text-[10px] font-semibold w-4 h-4 rounded-full inline-flex items-center justify-center">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <Link
              href="/cart"
              aria-label={`Shopping bag (${cart.itemCount} items)`}
              className="relative p-2 text-[#252525] hover:text-[#344E41] hover:bg-[#F3EDE3] rounded-full transition-colors min-w-[40px] min-h-[40px] inline-flex items-center justify-center"
            >
              <ShoppingBag className="w-[19px] h-[19px]" strokeWidth={1.6} />
              {cart.itemCount > 0 && (
                <span className="absolute top-1 right-1 bg-[#344E41] text-[#FAF7F0] text-[10px] font-semibold min-w-[16px] h-4 px-1 rounded-full inline-flex items-center justify-center">
                  {cart.itemCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-[#E5DDD0] bg-[#F3EDE3]/85 backdrop-blur-sm">
            <div className="max-w-3xl mx-auto px-4 py-3.5">
              <search>
                <form onSubmit={handleSearch} className="flex items-center gap-2">
                  <label htmlFor="header-search-input" className="visually-hidden">
                    Search handmade flowers and gifts
                  </label>
                  <input
                    ref={searchInputRef}
                    id="header-search-input"
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search tulips, daisy mini bouquet, sunflower pot, claw clips..."
                    className="flex-1 bg-[#FAF7F0] border border-[#D8CEC0] rounded-full px-5 py-2.5 text-sm text-[#252525] placeholder:text-[#7E776D] focus:border-[#344E41] focus:outline-none min-h-[44px]"
                  />
                  <button
                    type="submit"
                    className="bg-[#344E41] text-[#FAF7F0] px-6 py-2.5 rounded-full text-sm font-medium hover:bg-[#283D33] transition-colors min-h-[44px]"
                  >
                    Search
                  </button>
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    aria-label="Close search"
                    className="p-2.5 text-[#5F5A52] hover:text-[#252525] rounded-full min-w-[44px] min-h-[44px] inline-flex items-center justify-center"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </form>
              </search>
            </div>
          </div>
        )}
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div
            className="absolute inset-0 bg-[#252525]/40 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            id="mobile-nav-drawer"
            aria-label="Mobile Navigation"
            className="absolute inset-y-0 left-0 w-[min(86vw,340px)] bg-[#FAF7F0] shadow-2xl flex flex-col overflow-y-auto"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5DDD0]">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-full text-[#252525] hover:bg-[#F3EDE3] min-w-[44px] min-h-[44px] inline-flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 px-5 py-5 space-y-1">
              {[
                { href: "/", label: "Home" },
                { href: "/shop", label: "Shop All Creations" },
                { href: "/custom-order", label: "Custom Order Request" },
                { href: "/track-order", label: "Track Your Order" },
                { href: "/about", label: "Our Story" },
                { href: "/faq", label: "FAQ" },
                { href: "/contact", label: "Contact Us" },
                { href: user ? "/account" : "/account/login", label: user ? "My Account & Referrals" : "Sign In / Register" },
                { href: "/cart", label: `Shopping Bag (${cart.itemCount})` },
                { href: "/wishlist", label: `Wishlist (${wishlistIds.length})` },
                ...(user?.role === "admin" ? [{ href: "/admin", label: "Admin Dashboard" }] : []),
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block px-3 py-3 rounded-lg text-[15px] transition-colors ${
                    pathname === item.href
                      ? "bg-[#F3EDE3] text-[#344E41] font-medium"
                      : "text-[#252525] hover:bg-[#F3EDE3]/70"
                  }`}
                >
                  {item.label}
                </Link>
              ))}

              <div className="pt-4 mt-4 border-t border-[#E5DDD0]">
                <p className="px-3 text-[11px] uppercase tracking-[0.16em] text-[#5F5A52] mb-2">
                  Collections
                </p>
                {categories.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/category/${cat.slug}`}
                    className="block px-3 py-2.5 text-sm text-[#252525] hover:text-[#344E41] rounded-lg hover:bg-[#F3EDE3]/60"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </nav>
          </aside>
        </div>
      )}
    </header>
  );
}
