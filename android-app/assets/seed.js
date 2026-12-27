// DIY Florest — Embedded Offline Catalog & Initial Admin Seed (no plaintext password stored!)
window.DF_SEED = {
  salt: "df_apk_v1_salt_92a8",
  settings: {
    brand_name: "DIY Florest",
    shop_name: "DIY Florest Handmade Studio",
    business_address: "Apna Shop Address yahan Admin → Settings me daalein",
    shop_landmark: "",
    shop_maps_url: "",
    support_hours: "Mon – Sat · 10:00 AM – 7:00 PM IST",
    contact_phone: "",
    whatsapp_number: "",
    gstin: "",
    tax_enabled: false,
    tax_rate_percent: 0,
    default_commission_type: "percent",
    default_commission_value: 10
  },
  categories: [
    { id: "cat_bouquets", name: "Flower Bouquets" },
    { id: "cat_mini", name: "Mini Bouquets" },
    { id: "cat_gifts", name: "Handmade Gifts" },
    { id: "cat_decor", name: "Decorative Crafts" },
    { id: "cat_accessories", name: "Accessories" },
    { id: "cat_custom", name: "Customized Gifts" }
  ],
  products: [
    { id: "prod_1", cat: "cat_bouquets", sku: "DF-BQ-001", name: "Dusty Rose & Ivory Tulip Bouquet", price: 1299, stock: 8, mto: true, lead: 3, image: "images/bouquet-rose-tulip.jpg", desc: "Nine-stem handmade chenille roses paired with velvety ivory tulips and sage eucalyptus in layered matte cream paper." },
    { id: "prod_2", cat: "cat_bouquets", sku: "DF-BQ-002", name: "Terracotta Peony & Peach Rose", price: 1499, stock: 5, mto: true, lead: 4, image: "images/bouquet-terracotta-peony.jpg", desc: "Rich terracotta peonies nestled with soft peach roses and deep forest green satin ribbon." },
    { id: "prod_3", cat: "cat_bouquets", sku: "DF-BQ-003", name: "Lavender Mist & Sage Wrap", price: 999, stock: 10, mto: false, lead: 2, image: "images/bouquet-lavender-sage.jpg", desc: "Airy lavender stalks, ivory baby's breath clusters, and sage eucalyptus in parchment wrap." },
    { id: "prod_4", cat: "cat_bouquets", sku: "DF-BQ-004", name: "Signature Garden Meadow Bouquet", price: 1799, stock: 4, mto: true, lead: 5, image: "images/hero-bouquet.jpg", desc: "Flagship mixed bouquet blending dusty rose tulips, terracotta ranunculus, daisies, and eucalyptus." },
    { id: "prod_5", cat: "cat_mini", sku: "DF-MN-001", name: "Chamomile Daisy & Lavender Mini", price: 499, stock: 16, mto: false, lead: 1, image: "images/bouquet-mini-daisy.jpg", desc: "Petite bundle of five terracotta-centered daisies with lavender sprigs tied in jute twine." },
    { id: "prod_6", cat: "cat_mini", sku: "DF-MN-002", name: "Single Artisan Rose Stem Favor", price: 299, stock: 30, mto: false, lead: 1, image: "images/artisan-process.jpg", desc: "Delicate hand-twisted velvety rose stem ideal for wedding favors and small gestures." },
    { id: "prod_7", cat: "cat_gifts", sku: "DF-GF-001", name: "Sunny Potted Sunflower & Chamomile", price: 899, stock: 9, mto: false, lead: 2, image: "images/gift-potted-sunflower.jpg", desc: "Cheerful handmade sunflower with chamomile stems inside a matte ivory ceramic pot." },
    { id: "prod_8", cat: "cat_gifts", sku: "DF-GF-002", name: "Ivory Lily Shadow-Box Frame", price: 1199, stock: 6, mto: true, lead: 4, image: "images/gift-lily-frame.jpg", desc: "Sculptural ivory pipe cleaner lily mounted on raw cotton paper inside a natural oak frame." },
    { id: "prod_9", cat: "cat_decor", sku: "DF-DC-001", name: "Terracotta Vase Poppy & Cosmos", price: 1399, stock: 5, mto: true, lead: 4, image: "images/decor-terracotta-vase.jpg", desc: "Dusty rose poppies and ivory cosmos arranged in a sculpted matte terracotta ceramic bud vase." },
    { id: "prod_10", cat: "cat_decor", sku: "DF-DC-002", name: "Sage & Blossom Brass Wreath", price: 1099, stock: 4, mto: true, lead: 5, image: "images/decor-wreath-botanical.jpg", desc: "Slender brushed brass wall hoop woven with sage leaves, dusty rose blooms, and chamomile." },
    { id: "prod_11", cat: "cat_accessories", sku: "DF-AC-001", name: "Blossom Claw Clips & Tulip Charm", price: 549, stock: 20, mto: false, lead: 1, image: "images/accessories-charms.jpg", desc: "Two dusty rose floral claw clips, an ivory tulip bag charm, and a mini terracotta daisy charm." },
    { id: "prod_12", cat: "cat_custom", sku: "DF-CS-001", name: "Bespoke Linen Keepsake Gift Box", price: 1899, stock: 10, mto: true, lead: 6, image: "images/custom-gift-box.jpg", desc: "Custom color handmade lily bouquet nestled in a reusable ivory linen keepsake box with note card." }
  ],
  users: [
    {
      id: "usr_admin_root",
      name: "Avilash (Admin)",
      email: "avilashku2234s@gmail.com",
      phone: "",
      role: "admin",
      approval_status: "approved",
      is_active: true,
      password_hash: "c6b17371c376f75f758e56d7068e4d3efd9a76d45efaed1e281404ff161d402d",
      recovery_pin_hash: "",
      pending_reset_hash: "",
      reset_requested_at: null,
      referral_code: "FLORJYZTD",
      custom_commission_type: "",
      custom_commission_value: null,
      cash_requested: false,
      created_at: new Date().toISOString()
    }
  ],
  coupons: [
    { code: "WELCOME10", type: "percent", value: 10, minOrder: 499, active: true }
  ],
  orders: [],
  commissions: [],
  cart: []
};
