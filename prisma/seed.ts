import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

const SIZES_TOP = ["XS", "S", "M", "L", "XL", "XXL"];
const SIZES_BOTTOM = ["28", "30", "32", "34", "36", "38"];

async function main() {
  console.log("Seeding BrahmaVastra…");

  // ── Admin ──
  const adminPassword = process.env.ADMIN_PASSWORD ?? "BrahmaVastra!2026$SecureA9!";
  if (process.env.NODE_ENV === "production" && !process.env.ADMIN_PASSWORD) {
    throw new Error("ADMIN_PASSWORD must be set in production to seed admin credentials.");
  }
  await db.adminUser.upsert({
    where: { email: "admin@brahmavastra.in" },
    update: {},
    create: {
      email: "admin@brahmavastra.in",
      name: "Super Admin",
      role: "SUPER_ADMIN",
      passwordHash: await bcrypt.hash(adminPassword, 12),
    },
  });

  // ── Settings ──
  const settings: Record<string, string> = {
    announcement: "Complimentary shipping on orders above ₹2,999 · Easy 7-day exchange",
    whatsapp: "919999900000",
    brandStory:
      "BrahmaVastra began in a family tailoring house, where cloth was treated as something close to sacred. We weave that inheritance into garments made for the present — precise cuts, honest fabrics, and details that reveal themselves slowly.",
    freeShippingAbove: "299900",
    shippingFee: "9900",
    codMaxOrder: "1500000",
    supportEmail: "care@brahmavastra.in",
    storeAddress: "Trimurti Chowk, Chhatrapati Sambhajinagar, Maharashtra 431001",
  };
  for (const [key, value] of Object.entries(settings)) {
    await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }

  // ── Categories ──
  const cats = [
    { name: "Shirts", slug: "shirts", description: "Structured and soft-washed shirts in breathable Indian cottons." },
    { name: "T-Shirts", slug: "t-shirts", description: "Heavyweight knits with a clean, editorial line." },
    { name: "Pants", slug: "pants", description: "Tailored and relaxed pants for every hour of the day." },
    { name: "Trousers", slug: "trousers", description: "Formal trousers with sharp, quiet tailoring." },
    { name: "Casual Wear", slug: "casual-wear", description: "Ease, engineered." },
    { name: "Formal Wear", slug: "formal-wear", description: "Occasion-ready formalwear." },
    { name: "Heritage Edit", slug: "heritage-edit", description: "Traditional-inspired contemporary clothing." },
  ];
  const catMap: Record<string, string> = {};
  for (const [i, c] of cats.entries()) {
    const cat = await db.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: { ...c, sortOrder: i, image: `/banners/cat-${c.slug}.svg` },
    });
    catMap[c.slug] = cat.id;
  }

  // ── Collections ──
  const monsoon = await db.collection.upsert({
    where: { slug: "monsoon-26" },
    update: {},
    create: { name: "Monsoon '26", slug: "monsoon-26", isFeatured: true, description: "Deep tones for the rains — breathable weaves, water-kissed hues.", banner: "/banners/hero-2.svg" },
  });

  // ── Size charts ──
  const topChart = await db.sizeChart.create({
    data: { name: "Shirts & T-Shirts — Regular", garment: "TOP" },
  });
  const topFields: [string, number[]][] = [
    ["Chest", [96, 100, 104, 108, 114, 120]],
    ["Shoulder", [43, 44.5, 46, 47.5, 49, 51]],
    ["Garment length", [70, 72, 74, 76, 78, 80]],
    ["Sleeve length", [61, 62, 63, 64, 65, 66]],
    ["Sleeve opening", [22, 23, 24, 25, 26, 27]],
    ["Bicep", [34, 36, 38, 40, 42, 44]],
    ["Waist", [92, 96, 100, 104, 110, 116]],
    ["Bottom opening", [96, 100, 104, 108, 114, 120]],
    ["Collar size", [38, 39, 40, 42, 44, 46]],
    ["Armhole", [46, 48, 50, 52, 54, 56]],
  ];
  for (const [i, [name, vals]] of topFields.entries()) {
    await db.measurementField.create({
      data: {
        sizeChartId: topChart.id, name, sortOrder: i,
        values: { create: SIZES_TOP.map((s, j) => ({ size: s, value: vals[j] })) },
      },
    });
  }

  const bottomChart = await db.sizeChart.create({
    data: { name: "Pants & Trousers — Tailored", garment: "BOTTOM" },
  });
  const bottomFields: [string, number[]][] = [
    ["Waist", [71, 76, 81, 86, 91, 96]],
    ["Hip", [94, 99, 104, 109, 114, 119]],
    ["Front rise", [26, 26.5, 27, 27.5, 28, 28.5]],
    ["Back rise", [36, 36.5, 37, 37.5, 38, 38.5]],
    ["Thigh", [58, 60, 62, 64, 66, 68]],
    ["Knee", [42, 43, 44, 45, 46, 47]],
    ["Bottom opening", [36, 37, 38, 39, 40, 41]],
    ["Inseam length", [76, 76, 77, 77, 78, 78]],
    ["Outseam length", [102, 103, 104, 105, 106, 107]],
    ["Total garment length", [104, 105, 106, 107, 108, 109]],
  ];
  for (const [i, [name, vals]] of bottomFields.entries()) {
    await db.measurementField.create({
      data: {
        sizeChartId: bottomChart.id, name, sortOrder: i,
        values: { create: SIZES_BOTTOM.map((s, j) => ({ size: s, value: vals[j] })) },
      },
    });
  }

  // ── Products ──
  type P = {
    name: string; slug: string; cat: string; price: number; sale?: number;
    fabric: string; composition: string; gsm: number; fit: string; pattern: string;
    sleeve?: string; collar?: string; waistType?: string; occasion: string;
    colors: [string, string][]; sizes: string[]; chart: string;
    isNew?: boolean; isBest?: boolean; badge?: string; short: string; img: string;
  };
  const products: P[] = [
    {
      name: "Sindhu Oxford Shirt", slug: "sindhu-oxford-shirt", cat: "shirts",
      price: 349900, sale: 289900, fabric: "Oxford cotton", composition: "100% Cotton",
      gsm: 180, fit: "Regular", pattern: "Solid", sleeve: "Full sleeve", collar: "Button-down",
      occasion: "Work / Casual", colors: [["Ivory", "#F6F1E7"], ["Ink", "#161210"]],
      sizes: SIZES_TOP, chart: "top", isBest: true, badge: "Bestseller",
      short: "A quietly structured Oxford in long-staple Indian cotton, cut for ease at the shoulder.",
      img: "/products/shirt-ivory.svg",
    },
    {
      name: "Deccan Linen Shirt", slug: "deccan-linen-shirt", cat: "shirts",
      price: 429900, fabric: "Pure linen", composition: "100% Linen",
      gsm: 160, fit: "Relaxed", pattern: "Solid", sleeve: "Full sleeve", collar: "Cuban",
      occasion: "Resort / Casual", colors: [["Sand", "#E7DCC8"], ["Clay", "#6E5B44"]],
      sizes: SIZES_TOP, chart: "top", isNew: true, badge: "New",
      short: "Breathable Deccan-summer linen with a relaxed Cuban collar and horn buttons.",
      img: "/products/shirt-sand.svg",
    },
    {
      name: "Bodhi Heavyweight Tee", slug: "bodhi-heavyweight-tee", cat: "t-shirts",
      price: 179900, sale: 149900, fabric: "Combed cotton jersey", composition: "100% Cotton",
      gsm: 240, fit: "Boxy", pattern: "Solid", sleeve: "Half sleeve", collar: "Crew neck",
      occasion: "Everyday", colors: [["Ink", "#161210"], ["Ivory", "#F6F1E7"], ["Copper", "#B4682E"]],
      sizes: SIZES_TOP, chart: "top", isBest: true,
      short: "240 GSM jersey with a clean boxy drop — the tee that anchors the wardrobe.",
      img: "/products/tee-ink.svg",
    },
    {
      name: "Kesar Pocket Tee", slug: "kesar-pocket-tee", cat: "t-shirts",
      price: 189900, fabric: "Slub cotton", composition: "100% Cotton",
      gsm: 200, fit: "Regular", pattern: "Slub", sleeve: "Half sleeve", collar: "Crew neck",
      occasion: "Everyday", colors: [["Saffron", "#C8842C"], ["Ivory", "#F6F1E7"]],
      sizes: SIZES_TOP, chart: "top", isNew: true, badge: "New",
      short: "A saffron-washed slub tee with a single chest pocket, garment-dyed for depth.",
      img: "/products/tee-saffron.svg",
    },
    {
      name: "Rajpath Pleated Trouser", slug: "rajpath-pleated-trouser", cat: "trousers",
      price: 449900, fabric: "Wool-touch poly viscose", composition: "70% Viscose, 30% Polyester",
      gsm: 260, fit: "Tapered", pattern: "Solid", waistType: "Single pleat",
      occasion: "Formal", colors: [["Charcoal", "#2A2622"], ["Sand", "#E7DCC8"]],
      sizes: SIZES_BOTTOM, chart: "bottom", isBest: true, badge: "Bestseller",
      short: "A single-pleat trouser with a high rise and a fall that photographs like architecture.",
      img: "/products/trouser-charcoal.svg",
    },
    {
      name: "Ghat Cotton Pant", slug: "ghat-cotton-pant", cat: "pants",
      price: 329900, sale: 279900, fabric: "Brushed cotton twill", composition: "98% Cotton, 2% Elastane",
      gsm: 280, fit: "Relaxed straight", pattern: "Twill", waistType: "Flat front",
      occasion: "Casual", colors: [["Clay", "#6E5B44"], ["Ink", "#161210"]],
      sizes: SIZES_BOTTOM, chart: "bottom", isNew: true,
      short: "Garment-washed twill pant with a relaxed straight leg and hidden coin pocket.",
      img: "/products/pant-clay.svg",
    },
    {
      name: "Varanasi Kurta Shirt", slug: "varanasi-kurta-shirt", cat: "heritage-edit",
      price: 389900, fabric: "Handloom cotton", composition: "100% Handloom Cotton",
      gsm: 170, fit: "Straight", pattern: "Textured weave", sleeve: "Full sleeve", collar: "Band collar",
      occasion: "Festive / Evening", colors: [["Ivory", "#F6F1E7"], ["Antique Gold", "#9C7A2F"]],
      sizes: SIZES_TOP, chart: "top", isBest: true, badge: "Heritage",
      short: "A kurta-length shirt in handloom cotton — tradition, re-drawn with a modern ruler.",
      img: "/products/kurta-gold.svg",
    },
    {
      name: "Sahyadri Overshirt", slug: "sahyadri-overshirt", cat: "casual-wear",
      price: 469900, fabric: "Cotton herringbone", composition: "100% Cotton",
      gsm: 300, fit: "Oversized", pattern: "Herringbone", sleeve: "Full sleeve", collar: "Spread",
      occasion: "Layering", colors: [["Ink", "#161210"], ["Clay", "#6E5B44"]],
      sizes: SIZES_TOP, chart: "top", isNew: true, badge: "New",
      short: "A structured herringbone overshirt that works as a third layer nine months a year.",
      img: "/products/overshirt-ink.svg",
    },
  ];

  for (const p of products) {
    const product = await db.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        name: p.name, slug: p.slug, sku: `BV-${p.slug.toUpperCase().slice(0, 12)}`,
        shortDesc: p.short,
        description:
          p.short +
          "\n\nCut and sewn in Maharashtra from responsibly sourced fabric. Pre-washed for minimal shrinkage. Pairs naturally with the rest of the BrahmaVastra wardrobe.",
        categoryId: catMap[p.cat], price: p.price, salePrice: p.sale ?? null,
        costPrice: Math.round(p.price * 0.45),
        fabric: p.fabric, composition: p.composition, gsm: p.gsm, fit: p.fit,
        pattern: p.pattern, sleeve: p.sleeve ?? "", collar: p.collar ?? "",
        waistType: p.waistType ?? "", stretch: p.composition.includes("Elastane") ? "Slight stretch" : "Non-stretch",
        transparency: "Opaque", occasion: p.occasion,
        isNewArrival: !!p.isNew, isBestSeller: !!p.isBest, badge: p.badge ?? "",
        sizeChartId: p.chart === "top" ? topChart.id : bottomChart.id,
        seoTitle: `${p.name} | BrahmaVastra`,
        seoDesc: p.short,
        images: {
          create: [
            { url: p.img, alt: `${p.name} — front view`, kind: "front", isPrimary: true, sortOrder: 0 },
            { url: p.img, alt: `${p.name} — back view`, kind: "back", sortOrder: 1 },
            { url: p.img, alt: `${p.name} — fabric close-up`, kind: "closeup", sortOrder: 2 },
          ],
        },
        faqs: {
          create: [
            { question: "Does this fit true to size?", answer: "Yes — see the size guide on this page for garment measurements in centimetres." },
            { question: "What is the return policy?", answer: "7-day easy return or exchange from delivery, provided tags are intact." },
          ],
        },
        variants: {
          create: p.colors.flatMap(([color, hex]) =>
            p.sizes.map((size, i) => ({
              sku: `BV-${p.slug.slice(0, 8).toUpperCase()}-${color.slice(0, 3).toUpperCase()}-${size}`,
              color, colorHex: hex, size,
              stock: i === p.sizes.length - 1 ? 2 : 8 + Math.floor(Math.random() * 12),
            }))
          ),
        },
      },
    });
    await db.productCollection.upsert({
      where: { productId_collectionId: { productId: product.id, collectionId: monsoon.id } },
      update: {},
      create: { productId: product.id, collectionId: monsoon.id },
    });
    // Seed a couple of approved reviews
    await db.review.createMany({
      data: [
        { productId: product.id, name: "Aarav M.", rating: 5, title: "Exceptional fabric", body: "The hand-feel is far above the price. Fit exactly as the size chart promised.", isApproved: true, isVerified: true },
        { productId: product.id, name: "Ishita K.", rating: 4, title: "Beautiful drape", body: "Colour is rich in person. Wish there were more colours.", isApproved: true, isVerified: true },
      ],
    });
  }

  // ── Banners ──
  await db.banner.createMany({
    data: [
      { headline: "Cloth, treated as sacred.", subline: "The Monsoon '26 collection — woven for the rains.", ctaLabel: "Explore the collection", ctaHref: "/shop?collection=monsoon-26", image: "/banners/hero-1.svg", sortOrder: 0 },
      { headline: "The Heritage Edit", subline: "Traditional silhouettes, re-drawn with a modern ruler.", ctaLabel: "Shop Heritage", ctaHref: "/shop?category=heritage-edit", image: "/banners/hero-2.svg", sortOrder: 1 },
    ],
  });

  // ── Coupons ──
  await db.coupon.upsert({
    where: { code: "WELCOME10" },
    update: {},
    create: { code: "WELCOME10", kind: "PERCENT", value: 10, minOrder: 199900, maxDiscount: 100000, firstOrderOnly: true },
  });
  await db.coupon.upsert({
    where: { code: "FREESHIP" },
    update: {},
    create: { code: "FREESHIP", kind: "FREE_SHIPPING", value: 0, minOrder: 149900 },
  });

  console.log("Seed complete.");
  console.log("Admin login → admin@brahmavastra.in");
}

main().finally(() => db.$disconnect());
