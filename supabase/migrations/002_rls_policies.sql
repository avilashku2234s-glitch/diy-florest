-- DIY Florest — Production Supabase Migration 002: Row Level Security (RLS)
-- Principle of least privilege: customers can only access their own records;
-- only admins (or server-side service role) can modify catalog, orders, and commissions.

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_active = TRUE
  );
$$;

-- Enable RLS on all sensitive tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_referral_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_attributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_payout_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_payout_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_audit_logs ENABLE ROW LEVEL SECURITY;

-- Public catalog read (active only)
CREATE POLICY "Public read active categories" ON public.categories FOR SELECT USING (is_active = TRUE OR public.is_admin());
CREATE POLICY "Admin write categories" ON public.categories FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read active products" ON public.products FOR SELECT USING (is_active = TRUE OR public.is_admin());
CREATE POLICY "Admin write products" ON public.products FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read product images" ON public.product_images FOR SELECT USING (TRUE);
CREATE POLICY "Admin write product images" ON public.product_images FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read product variants" ON public.product_variants FOR SELECT USING (is_active = TRUE OR public.is_admin());
CREATE POLICY "Admin write product variants" ON public.product_variants FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Profiles: own read/update (cannot escalate role)
CREATE POLICY "Own profile read" ON public.profiles FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "Own profile update" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "Admin manage profiles" ON public.profiles FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Addresses & Wishlists: strictly scoped to owner
CREATE POLICY "Own addresses" ON public.addresses FOR ALL USING (auth.uid() = user_id OR public.is_admin()) WITH CHECK (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Own wishlist" ON public.wishlists FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Coupons: admin only direct table access (public validates via server API route)
CREATE POLICY "Admin manage coupons" ON public.coupons FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Orders & Order Items: customer sees own, admin manages all
CREATE POLICY "Own orders read" ON public.orders FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Admin manage orders" ON public.orders FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Own order items read" ON public.order_items FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin()))
);
CREATE POLICY "Admin manage order items" ON public.order_items FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Payments: admin read/write only (never directly writable from browser)
CREATE POLICY "Admin view payments" ON public.payments FOR SELECT USING (public.is_admin());

-- Reviews: public reads approved only, users insert own (unapproved initially)
CREATE POLICY "Public read approved reviews" ON public.reviews FOR SELECT USING (is_approved = TRUE OR auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Authenticated submit review" ON public.reviews FOR INSERT WITH CHECK (auth.uid() = user_id AND is_approved = FALSE);
CREATE POLICY "Admin manage reviews" ON public.reviews FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Custom Orders: own read, admin manages all
CREATE POLICY "Own custom orders read" ON public.custom_orders FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Admin manage custom orders" ON public.custom_orders FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Referral tables: strict owner-scoped reads, server/admin-only mutations
CREATE POLICY "Read referral settings" ON public.referral_settings FOR SELECT USING (TRUE);
CREATE POLICY "Admin update referral settings" ON public.referral_settings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Own referral profile read" ON public.customer_referral_profiles FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Admin manage referral profiles" ON public.customer_referral_profiles FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Own referral attribution read" ON public.referral_attributions FOR SELECT USING (auth.uid() = referrer_user_id OR auth.uid() = referred_user_id OR public.is_admin());
CREATE POLICY "Admin manage referral attributions" ON public.referral_attributions FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Own referral commissions read" ON public.referral_commissions FOR SELECT USING (auth.uid() = referrer_user_id OR public.is_admin());
CREATE POLICY "Admin manage referral commissions" ON public.referral_commissions FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Own payout requests read" ON public.referral_payout_requests FOR SELECT USING (auth.uid() = referrer_user_id OR public.is_admin());
CREATE POLICY "Admin manage payout requests" ON public.referral_payout_requests FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Own payout transactions read" ON public.referral_payout_transactions FOR SELECT USING (auth.uid() = referrer_user_id OR public.is_admin());
CREATE POLICY "Admin manage payout transactions" ON public.referral_payout_transactions FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admin read referral audit logs" ON public.referral_audit_logs FOR SELECT USING (public.is_admin());
