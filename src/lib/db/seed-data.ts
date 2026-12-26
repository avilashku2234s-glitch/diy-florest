export interface SeedCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  sort_order: number;
  commission_rate: number | null;
}

export interface SeedProduct {
  id: string;
  category_id: string;
  sku: string;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  price: number;
  compare_at_price: number | null;
  stock_qty: number;
  low_stock_threshold: number;
  is_made_to_order: number;
  lead_time_days: number;
  is_featured: number;
  is_bestseller: number;
  is_new_arrival: number;
  materials: string;
  care_instructions: string;
  customization_options: string[];
  images: Array<{ url: string; alt_text: string }>;
  variants: Array<{
    variant_type: "color" | "size";
    label: string;
    value: string;
    color_hex?: string;
    price_delta?: number;
  }>;
  commission_type?: "percent" | "fixed" | null;
  commission_value?: number | null;
}

export const SEED_CATEGORIES: SeedCategory[] = [
  {
    id: "cat_bouquets",
    name: "Flower Bouquets",
    slug: "flower-bouquets",
    description:
      "Full hand-twisted pipe cleaner bouquets wrapped in layered matte paper with satin ribbon — blooms that never wilt.",
    image_url: "/images/bouquet-rose-tulip.jpg",
    sort_order: 1,
    commission_rate: null,
  },
  {
    id: "cat_mini",
    name: "Mini Bouquets",
    slug: "mini-bouquets",
    description:
      "Petite token bouquets crafted for study desks, thank-you notes, return favors, and everyday gifting.",
    image_url: "/images/bouquet-mini-daisy.jpg",
    sort_order: 2,
    commission_rate: null,
  },
  {
    id: "cat_gifts",
    name: "Handmade Gifts",
    slug: "handmade-gifts",
    description:
      "Potted florals, framed shadow-box keepsakes, and linen-boxed botanical gifts made slowly by hand.",
    image_url: "/images/gift-potted-sunflower.jpg",
    sort_order: 3,
    commission_rate: null,
  },
  {
    id: "cat_decor",
    name: "Decorative Crafts",
    slug: "decorative-crafts",
    description:
      "Botanical brass-hoop wreaths and sculpted stem arrangements designed to warm modern Indian interiors.",
    image_url: "/images/decor-terracotta-vase.jpg",
    sort_order: 4,
    commission_rate: null,
  },
  {
    id: "cat_accessories",
    name: "Accessories",
    slug: "accessories",
    description:
      "Wearable and everyday chenille flower claw clips, tulip bag charms, and handcrafted daisy keychains.",
    image_url: "/images/accessories-charms.jpg",
    sort_order: 5,
    commission_rate: 12,
  },
  {
    id: "cat_custom",
    name: "Customized Gifts",
    slug: "customized-gifts",
    description:
      "Bespoke color palettes, curated stem mixes, and personalized keepsake boxes tailored to your occasion.",
    image_url: "/images/custom-gift-box.jpg",
    sort_order: 6,
    commission_rate: null,
  },
];

export const SEED_PRODUCTS: SeedProduct[] = [
  {
    id: "prod_dusty_rose_tulip",
    category_id: "cat_bouquets",
    sku: "DF-BQ-001",
    name: "Dusty Rose & Ivory Tulip Bouquet",
    slug: "dusty-rose-ivory-tulip-bouquet",
    short_description: "Hand-twisted blush roses paired with velvety ivory tulips and sage eucalyptus.",
    description:
      "Our signature nine-stem arrangement combines layered dusty rose chenille roses, sculpted ivory tulips, and delicate forest-green eucalyptus sprigs. Finished in matte cream layered wrapping paper and tied with a sage grosgrain ribbon, it arrives ready to gift and stays fresh for years without a drop of water.",
    price: 1299,
    compare_at_price: null,
    stock_qty: 8,
    low_stock_threshold: 3,
    is_made_to_order: 1,
    lead_time_days: 3,
    is_featured: 1,
    is_bestseller: 1,
    is_new_arrival: 0,
    materials: "Premium dense chenille pipe cleaners, coated floral wire, cream Korean matte wrap, sage grosgrain ribbon.",
    care_instructions: "Dust lightly with a dry soft brush or cool air. Keep away from direct harsh sunlight and moisture to preserve color.",
    customization_options: ["Handwritten gift card message", "Custom ribbon shade", "Extra stem add-on"],
    images: [
      { url: "/images/bouquet-rose-tulip.jpg", alt_text: "Dusty Rose and Ivory Tulip handmade pipe cleaner bouquet wrapped in cream paper" },
      { url: "/images/artisan-process.jpg", alt_text: "Artisan hands shaping blush dusty rose chenille petals on a wooden craft table" },
    ],
    variants: [
      { variant_type: "color", label: "Dusty Rose & Ivory", value: "dusty-rose-ivory", color_hex: "#D8A7A7" },
      { variant_type: "color", label: "Warm Terracotta & Cream", value: "terracotta-cream", color_hex: "#C77D60" },
      { variant_type: "color", label: "Sage & Ivory", value: "sage-ivory", color_hex: "#A3B18A" },
      { variant_type: "size", label: "Classic (9 stems)", value: "classic", price_delta: 0 },
      { variant_type: "size", label: "Grand (15 stems)", value: "grand", price_delta: 450 },
    ],
  },
  {
    id: "prod_terracotta_peony",
    category_id: "cat_bouquets",
    sku: "DF-BQ-002",
    name: "Terracotta Peony & Peach Rose Bouquet",
    slug: "terracotta-peony-peach-rose-bouquet",
    short_description: "Rich terracotta peonies nestled with blush peach roses and forest green ribbon.",
    description:
      "Inspired by warm earth tones, this statement bouquet pairs generously petaled terracotta peonies with soft peach roses, cream filler blossoms, and sage stems. Wrapped in textured ivory paper and bound with deep forest satin ribbon — ideal for anniversaries, housewarmings, and milestone celebrations.",
    price: 1499,
    compare_at_price: null,
    stock_qty: 5,
    low_stock_threshold: 2,
    is_made_to_order: 1,
    lead_time_days: 4,
    is_featured: 1,
    is_bestseller: 1,
    is_new_arrival: 1,
    materials: "Velvet-grade chenille stems, floral tape, crinkle cream wrapping sheets, deep forest satin ribbon.",
    care_instructions: "Store upright in a dry space or display inside a vase after unwrapping. Gently reshape petals by hand if pressed in transit.",
    customization_options: ["Handwritten gift card message", "Swap ribbon to cream or sage"],
    images: [
      { url: "/images/bouquet-terracotta-peony.jpg", alt_text: "Terracotta peony and peach rose handmade pipe cleaner bouquet with forest green ribbon" },
      { url: "/images/hero-bouquet.jpg", alt_text: "Handmade bouquet styled on travertine stone in morning window light" },
    ],
    variants: [
      { variant_type: "color", label: "Terracotta & Peach", value: "terracotta-peach", color_hex: "#C77D60" },
      { variant_type: "color", label: "Dusty Rose & Blush", value: "dusty-rose-blush", color_hex: "#D8A7A7" },
      { variant_type: "size", label: "Standard (8 blooms)", value: "standard", price_delta: 0 },
      { variant_type: "size", label: "Luxe (12 blooms)", value: "luxe", price_delta: 500 },
    ],
  },
  {
    id: "prod_lavender_sage",
    category_id: "cat_bouquets",
    sku: "DF-BQ-003",
    name: "Lavender Mist & Sage Eucalyptus Wrap",
    slug: "lavender-mist-sage-eucalyptus-wrap",
    short_description: "Airy lavender stalks, cloud-like baby's breath, and soft sage eucalyptus.",
    description:
      "A calm, garden-inspired bouquet handcrafted with tall lavender spikes, delicate ivory baby's breath clusters, and structured sage eucalyptus leaves. Wrapped in unbleached parchment paper with a pale cream satin bow for understated elegance.",
    price: 999,
    compare_at_price: null,
    stock_qty: 10,
    low_stock_threshold: 3,
    is_made_to_order: 0,
    lead_time_days: 2,
    is_featured: 1,
    is_bestseller: 0,
    is_new_arrival: 1,
    materials: "Soft-touch chenille pipe cleaners, fine floral wire, natural parchment kraft paper, cream satin ribbon.",
    care_instructions: "Keep dry and gently fluff stems with your fingers. Avoid heavy stacking.",
    customization_options: ["Handwritten gift card message", "Add lavender essential paper sachet note"],
    images: [
      { url: "/images/bouquet-lavender-sage.jpg", alt_text: "Lavender mist, sage eucalyptus, and ivory baby's breath pipe cleaner bouquet" },
    ],
    variants: [
      { variant_type: "color", label: "Soft Lavender & Sage", value: "lavender-sage", color_hex: "#A89CC8" },
      { variant_type: "color", label: "Ivory & Sage", value: "ivory-sage", color_hex: "#A3B18A" },
      { variant_type: "size", label: "Standard Wrap", value: "standard", price_delta: 0 },
      { variant_type: "size", label: "Full Bundle", value: "full", price_delta: 350 },
    ],
  },
  {
    id: "prod_mini_daisy",
    category_id: "cat_mini",
    sku: "DF-MN-001",
    name: "Chamomile Daisy & Lavender Mini Bouquet",
    slug: "chamomile-daisy-lavender-mini-bouquet",
    short_description: "A petite bundle of five terracotta-centered daisies with lavender sprigs.",
    description:
      "Thoughtfully sized to slip beside a birthday note, coffee table book, or desk vase. Features five crisp ivory daisies with warm terracotta centers accented by soft lavender buds, wrapped in ivory tissue and tied with natural jute twine.",
    price: 499,
    compare_at_price: null,
    stock_qty: 16,
    low_stock_threshold: 4,
    is_made_to_order: 0,
    lead_time_days: 2,
    is_featured: 1,
    is_bestseller: 1,
    is_new_arrival: 0,
    materials: "Chenille pipe cleaners, pleated ivory tissue, matte wrap paper, natural jute twine.",
    care_instructions: "Brush gently if dusty. Can stand in a narrow bud vase or rest flat as a keepsake.",
    customization_options: ["Short gift tag note", "Bulk favor ribbon tag"],
    images: [
      { url: "/images/bouquet-mini-daisy.jpg", alt_text: "Mini handmade pipe cleaner bouquet of five white daisies and lavender sprigs tied with twine" },
    ],
    variants: [
      { variant_type: "color", label: "Ivory & Terracotta", value: "ivory-terracotta", color_hex: "#C77D60" },
      { variant_type: "color", label: "Ivory & Mustard", value: "ivory-mustard", color_hex: "#D6A84F" },
      { variant_type: "size", label: "Petite (5 blooms)", value: "petite", price_delta: 0 },
      { variant_type: "size", label: "Duo Pack (2 minis)", value: "duo", price_delta: 449 },
    ],
  },
  {
    id: "prod_meadow_hero_bouquet",
    category_id: "cat_bouquets",
    sku: "DF-BQ-004",
    name: "The Signature Garden Meadow Bouquet",
    slug: "signature-garden-meadow-bouquet",
    short_description: "Our hero mixed bouquet blending dusty rose tulips, ranunculus, daisies & eucalyptus.",
    description:
      "Crafted as our studio's flagship gift piece, the Signature Garden Meadow brings together sculpted dusty rose tulips, layered terracotta ranunculus blooms, ivory daisies, and arcing sage eucalyptus branches in warm kraft wrapping tied with raw-edge sage silk ribbon.",
    price: 1799,
    compare_at_price: null,
    stock_qty: 4,
    low_stock_threshold: 2,
    is_made_to_order: 1,
    lead_time_days: 5,
    is_featured: 1,
    is_bestseller: 1,
    is_new_arrival: 1,
    materials: "Premium high-density chenille stems, floral wire armature, unbleached kraft paper, frayed sage silk ribbon.",
    care_instructions: "Reshape petals gently after unpacking. Keep away from water and open flames.",
    customization_options: ["Complimentary cotton deckle gift card", "Preferred color emphasis"],
    images: [
      { url: "/images/hero-bouquet.jpg", alt_text: "Signature Garden Meadow handmade pipe cleaner flower bouquet on travertine table" },
      { url: "/images/artisan-process.jpg", alt_text: "Handcrafting each petal in the DIY Florest studio" },
    ],
    variants: [
      { variant_type: "color", label: "Meadow Signature", value: "meadow-signature", color_hex: "#D8A7A7" },
      { variant_type: "color", label: "Earthy Terracotta", value: "earthy-terracotta", color_hex: "#C77D60" },
      { variant_type: "size", label: "Signature (12 stems)", value: "signature", price_delta: 0 },
      { variant_type: "size", label: "Statement (18 stems)", value: "statement", price_delta: 650 },
    ],
  },
  {
    id: "prod_potted_sunflower",
    category_id: "cat_gifts",
    sku: "DF-GF-001",
    name: "Sunny Day Potted Sunflower & Chamomile",
    slug: "sunny-day-potted-sunflower-chamomile",
    short_description: "Cheerful handmade sunflower with chamomile stems in a matte ivory ceramic pot.",
    description:
      "A joyful, low-maintenance desk companion that brings warmth to any corner. Hand-twisted golden sunflower petals and deep espresso center sit beside three ivory chamomile blooms and sage leaves nestled in moss inside a matte ivory ceramic planter.",
    price: 899,
    compare_at_price: null,
    stock_qty: 9,
    low_stock_threshold: 3,
    is_made_to_order: 0,
    lead_time_days: 3,
    is_featured: 1,
    is_bestseller: 1,
    is_new_arrival: 0,
    materials: "Velvet chenille pipe cleaners, dried natural moss topper, matte glazed ceramic pot.",
    care_instructions: "Wipe ceramic pot with a soft dry cloth. Keep chenille blooms dry and out of humid bathrooms.",
    customization_options: ["Add mini wooden message pick", "Gift box wrapping"],
    images: [
      { url: "/images/gift-potted-sunflower.jpg", alt_text: "Handmade pipe cleaner sunflower and chamomile arranged in a matte ivory ceramic pot" },
    ],
    variants: [
      { variant_type: "color", label: "Golden Sunflower", value: "golden", color_hex: "#D4A33A" },
      { variant_type: "color", label: "Cream & Terracotta", value: "cream-terracotta", color_hex: "#C77D60" },
      { variant_type: "size", label: "Single Pot", value: "single", price_delta: 0 },
    ],
  },
  {
    id: "prod_lily_frame",
    category_id: "cat_gifts",
    sku: "DF-GF-002",
    name: "Ivory Lily Pressed Shadow-Box Frame",
    slug: "ivory-lily-shadow-box-frame",
    short_description: "A sculptural ivory pipe cleaner lily framed on raw cotton deckle-edge paper.",
    description:
      "Wall-ready botanical art that reimagines pressed flower heirlooms in soft three-dimensional texture. Each ivory lily is shaped stitch-by-stitch, mounted on handmade cotton paper, and sealed inside a natural oak shadow-box frame.",
    price: 1199,
    compare_at_price: null,
    stock_qty: 6,
    low_stock_threshold: 2,
    is_made_to_order: 1,
    lead_time_days: 4,
    is_featured: 0,
    is_bestseller: 0,
    is_new_arrival: 1,
    materials: "Chenille stems, raw cotton deckle-edge archival paper, natural oak shadow-box frame with clear acrylic front.",
    care_instructions: "Hang away from direct afternoon sunlight. Wipe frame glass gently with microfiber cloth.",
    customization_options: ["Calligraphed date or initials on backing", "Choose blossom color"],
    images: [
      { url: "/images/gift-lily-frame.jpg", alt_text: "Handmade ivory pipe cleaner lily framed in a natural oak shadow box" },
    ],
    variants: [
      { variant_type: "color", label: "Ivory Lily", value: "ivory", color_hex: "#F3EDE3" },
      { variant_type: "color", label: "Blush Rose", value: "blush", color_hex: "#D8A7A7" },
      { variant_type: "size", label: "A5 Frame (6×8 in)", value: "a5", price_delta: 0 },
      { variant_type: "size", label: "A4 Frame (8×12 in)", value: "a4", price_delta: 400 },
    ],
  },
  {
    id: "prod_terracotta_vase_set",
    category_id: "cat_decor",
    sku: "DF-DC-001",
    name: "Terracotta Vase Poppy & Cosmos Set",
    slug: "terracotta-vase-poppy-cosmos-set",
    short_description: "Dusty rose poppies, ivory cosmos, and sage stems in a sculpted terracotta bud vase.",
    description:
      "Designed to style bookshelves, dining consoles, and bedside tables effortlessly. Includes two open dusty rose poppies, three ivory cosmos blossoms, and tall sage eucalyptus twigs arranged inside a matte terracotta ceramic vessel.",
    price: 1399,
    compare_at_price: null,
    stock_qty: 5,
    low_stock_threshold: 2,
    is_made_to_order: 1,
    lead_time_days: 4,
    is_featured: 1,
    is_bestseller: 0,
    is_new_arrival: 1,
    materials: "Dense chenille pipe cleaners, floral stem wire, hand-finished matte terracotta ceramic vase.",
    care_instructions: "Stems can be bent slightly to suit your shelf height. Keep dry.",
    customization_options: ["Stems only (without vase)", "Custom flower shade pairing"],
    images: [
      { url: "/images/decor-terracotta-vase.jpg", alt_text: "Decorative pipe cleaner poppies and cosmos inside a matte terracotta vase" },
    ],
    variants: [
      { variant_type: "color", label: "Dusty Rose & Ivory", value: "rose-ivory", color_hex: "#D8A7A7" },
      { variant_type: "color", label: "Terracotta & Cream", value: "terracotta-cream", color_hex: "#C77D60" },
      { variant_type: "size", label: "With Ceramic Vase", value: "with-vase", price_delta: 0 },
      { variant_type: "size", label: "Stems Only", value: "stems-only", price_delta: -350 },
    ],
  },
  {
    id: "prod_botanical_wreath",
    category_id: "cat_decor",
    sku: "DF-DC-002",
    name: "Sage & Blossom Brass Hoop Wreath",
    slug: "sage-blossom-brass-hoop-wreath",
    short_description: "Slender brushed brass wall hoop woven with sage leaves and mini blossoms.",
    description:
      "An airy, minimalist wall accent crafted by hand on a lightweight brushed brass hoop. Half-draped with velvety sage green foliage, dusty rose mini blossoms, and cream chamomile blooms — perfect for entryways, nurseries, and bedroom walls.",
    price: 1099,
    compare_at_price: null,
    stock_qty: 4,
    low_stock_threshold: 2,
    is_made_to_order: 1,
    lead_time_days: 5,
    is_featured: 0,
    is_bestseller: 0,
    is_new_arrival: 1,
    materials: "Brushed brass-tone metal hoop, chenille pipe cleaner foliage & flowers, silk hanging twine.",
    care_instructions: "Hang indoors on a small brass pin. Lightly dust petals occasionally.",
    customization_options: ["Add custom floral palette", "Door welcome ribbon tag"],
    images: [
      { url: "/images/decor-wreath-botanical.jpg", alt_text: "Circular brass hoop wreath woven with handmade sage leaves and dusty rose blossoms" },
    ],
    variants: [
      { variant_type: "color", label: "Sage & Dusty Rose", value: "sage-rose", color_hex: "#A3B18A" },
      { variant_type: "color", label: "All Ivory & Sage", value: "ivory-sage", color_hex: "#FAF7F0" },
      { variant_type: "size", label: "10-inch Hoop", value: "10in", price_delta: 0 },
      { variant_type: "size", label: "12-inch Hoop", value: "12in", price_delta: 250 },
    ],
  },
  {
    id: "prod_floral_accessory_set",
    category_id: "cat_accessories",
    sku: "DF-AC-001",
    name: "Blossom Claw Clips & Tulip Charm Set",
    slug: "blossom-claw-clips-tulip-charm-set",
    short_description: "Velvety floral hair claw clips paired with a tulip keychain and mini daisy charm.",
    description:
      "Bring a touch of handmade softness to everyday routines. Each curated accessory set features two dusty rose chenille-wrapped floral claw clips, an ivory tulip bag charm on an antique brass clasp, and a warm terracotta daisy charm.",
    price: 549,
    compare_at_price: null,
    stock_qty: 20,
    low_stock_threshold: 5,
    is_made_to_order: 0,
    lead_time_days: 2,
    is_featured: 0,
    is_bestseller: 1,
    is_new_arrival: 0,
    materials: "Soft chenille wraps, sturdy matte resin claw clip base, antique brass key rings and lobster clasps.",
    care_instructions: "Avoid soaking in water or spraying perfume directly onto chenille fibers.",
    customization_options: ["Choose tulip charm color", "Gift pouch note"],
    images: [
      { url: "/images/accessories-charms.jpg", alt_text: "Handmade pipe cleaner dusty rose hair claw clips, tulip keychain, and daisy charm" },
    ],
    variants: [
      { variant_type: "color", label: "Dusty Rose Set", value: "dusty-rose", color_hex: "#D8A7A7" },
      { variant_type: "color", label: "Sage & Ivory Set", value: "sage-ivory", color_hex: "#A3B18A" },
      { variant_type: "size", label: "Complete 4-pc Set", value: "4pc", price_delta: 0 },
      { variant_type: "size", label: "Tulip Charm Only", value: "charm", price_delta: -300 },
    ],
    commission_type: "percent",
    commission_value: 12,
  },
  {
    id: "prod_custom_keepsake_box",
    category_id: "cat_custom",
    sku: "DF-CS-001",
    name: "Bespoke Linen Keepsake Lily Gift Box",
    slug: "bespoke-linen-keepsake-lily-gift-box",
    short_description: "Custom color handmade lily bouquet nestled in a reusable ivory linen gift box.",
    description:
      "Created exclusively around your story and occasion. Choose your preferred bloom colors, silk ribbon hue, and personal message written on a textured cotton deckle-edge card — presented inside a keepsake linen-bound box crafted to be treasured long after gifting.",
    price: 1899,
    compare_at_price: null,
    stock_qty: 10,
    low_stock_threshold: 2,
    is_made_to_order: 1,
    lead_time_days: 6,
    is_featured: 1,
    is_bestseller: 0,
    is_new_arrival: 1,
    materials: "Custom-selected chenille stems, rigid linen-wrapped keepsake box, silk ribbon, cotton deckle-edge note card.",
    care_instructions: "Store flat inside the keepsake box when traveling, or lift out and arrange upright for display.",
    customization_options: ["Custom flower color palette", "Handwritten cotton note card", "Occasion ribbon color"],
    images: [
      { url: "/images/custom-gift-box.jpg", alt_text: "Open ivory linen keepsake box with bespoke handmade pink pipe cleaner lily bouquet" },
      { url: "/images/artisan-process.jpg", alt_text: "Bespoke petals handcrafted to order in our studio" },
    ],
    variants: [
      { variant_type: "color", label: "Blush Pink & Sage", value: "blush-sage", color_hex: "#D8A7A7" },
      { variant_type: "color", label: "Ivory & Gold", value: "ivory-gold", color_hex: "#E6D5B8" },
      { variant_type: "color", label: "Custom (Note Below)", value: "custom", color_hex: "#A3B18A" },
      { variant_type: "size", label: "Standard Box", value: "standard", price_delta: 0 },
      { variant_type: "size", label: "Heirloom Large Box", value: "large", price_delta: 550 },
    ],
  },
  {
    id: "prod_mini_rose_favor",
    category_id: "cat_mini",
    sku: "DF-MN-002",
    name: "Single Artisan Rose Stem Favor",
    slug: "single-artisan-rose-stem-favor",
    short_description: "A single hand-twisted velvety rose stem ideal for wedding favors and small gestures.",
    description:
      "Delicate, timeless, and completely handmade from dense chenille stems. Ideal as a thoughtful standalone gesture, bookmark accompaniment, or ordered in sets for weddings, baby showers, and festive hampers.",
    price: 299,
    compare_at_price: null,
    stock_qty: 30,
    low_stock_threshold: 8,
    is_made_to_order: 0,
    lead_time_days: 2,
    is_featured: 0,
    is_bestseller: 0,
    is_new_arrival: 0,
    materials: "Dense velvet chenille stems, floral wire stem, single sleeve kraft wrap.",
    care_instructions: "Dust lightly with a dry brush. Keep away from water.",
    customization_options: ["Custom petal shade", "Event thank-you tag"],
    images: [
      { url: "/images/artisan-process.jpg", alt_text: "Hand-twisted dusty rose chenille stem made individually in our studio" },
    ],
    variants: [
      { variant_type: "color", label: "Dusty Rose", value: "dusty-rose", color_hex: "#D8A7A7" },
      { variant_type: "color", label: "Warm Terracotta", value: "terracotta", color_hex: "#C77D60" },
      { variant_type: "color", label: "Ivory Cream", value: "ivory", color_hex: "#F3EDE3" },
      { variant_type: "size", label: "Single Stem", value: "single", price_delta: 0 },
      { variant_type: "size", label: "Set of 3 Stems", value: "trio", price_delta: 549 },
    ],
  },
];

export const SEED_FAQS = [
  {
    id: "faq_1",
    category: "Handmade & Materials",
    question: "Are your flowers really made from pipe cleaners?",
    answer:
      "Yes! Every DIY Florest bloom is individually hand-twisted from high-density, velvet-soft chenille pipe cleaners over floral wire armatures. Unlike fresh flowers, they hold their shape and color for years with minimal care.",
    sort_order: 1,
  },
  {
    id: "faq_2",
    category: "Handmade & Materials",
    question: "How long does it take to prepare a Made to Order piece?",
    answer:
      "Ready-to-ship pieces dispatch within 1–2 working days. Made to Order bouquets and custom keepsake boxes generally take 3–6 working days to craft, wrap, and inspect before shipping. Exact lead times are shown on every product page.",
    sort_order: 2,
  },
  {
    id: "faq_3",
    category: "Shipping & Delivery",
    question: "Do you ship across India?",
    answer:
      "Yes, we ship pan-India using tracked courier partners. Enter your 6-digit Indian PIN code during checkout to see estimated shipping fees and delivery windows.",
    sort_order: 3,
  },
  {
    id: "faq_4",
    category: "Custom Orders",
    question: "Can I request custom colors, flowers, or bulk wedding favors?",
    answer:
      "Absolutely. Visit our Custom Order page to share your preferred palette, flower types, size, budget, and optional reference images. Our studio will review your request and respond with a tailored quote and timeline.",
    sort_order: 4,
  },
  {
    id: "faq_5",
    category: "Payments & Returns",
    question: "Which payment methods are supported?",
    answer:
      "Our checkout is prepared for Razorpay supporting UPI, Credit/Debit Cards, and Net Banking, plus Cash on Delivery when enabled by the store owner. When external payment keys are not yet configured, the site runs in clearly labeled Demo Mode.",
    sort_order: 5,
  },
  {
    id: "faq_6",
    category: "Refer & Earn",
    question: "How does the DIY Florest Referral & Commission program work?",
    answer:
      "Every registered customer receives a unique referral code (for example, FLOR8K2P). Share your link with friends — when they make an eligible purchase, you earn a commission that moves from Pending to Approved after delivery and the return holding period.",
    sort_order: 6,
  },
];

export const SEED_STORE_SETTINGS: Record<string, string> = {
  brand_name: "DIY Florest",
  tagline: "Handmade with Love, Made to Last.",
  announcement_text:
    "Order online & pick up at our shop · Pay offline at the counter · Invoice issued on pickup",
  announcement_enabled: "true",
  contact_email: "hello@diyflorest.example",
  contact_phone: "",
  whatsapp_number: "",
  whatsapp_default_message: "Hi DIY Florest! I would like to enquire about handmade pipe cleaner flowers and shop pickup.",
  business_address: "DIY Florest Studio — Configure your exact shop address in Admin → Store Settings",
  shop_name: "DIY Florest Handmade Studio",
  shop_landmark: "Configure landmark in Admin → Store Settings",
  shop_maps_url: "",
  shop_pickup_note: "Please show your Order ID (DF-XXXXXX) at the shop counter to inspect, pay, and collect your handmade order.",
  gstin: "",
  tax_enabled: "false",
  tax_rate_percent: "0",
  cod_enabled: "false",
  cod_fee: "0",
  free_shipping_threshold: "0",
  flat_shipping_fee: "0",
  instagram_handle: "@diyflorest",
  instagram_url: "",
  facebook_url: "",
  pinterest_url: "",
  hero_heading: "Handmade with Love, Made to Last.",
  hero_subheading:
    "Reserve your handmade pipe cleaner flower bouquets and keepsake gifts online, then visit our shop to inspect and pick them up fresh.",
  hero_image: "/images/hero-bouquet.jpg",
  custom_banner_heading: "Crafted Around Your Story",
  custom_banner_text:
    "Planning an anniversary, birthday, or intimate celebration? Request custom colors, favorite blooms, and a handwritten cotton card for shop pickup.",
  support_hours: "Mon – Sat · 10:00 AM – 7:00 PM IST (configurable)",
};
