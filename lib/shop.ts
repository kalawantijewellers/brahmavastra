import "server-only";
import { db } from "./db";

export type ShopFilters = {
  category?: string;
  collection?: string;
  q?: string;
  size?: string;
  color?: string;
  fabric?: string;
  fit?: string;
  pattern?: string;
  sleeve?: string;
  occasion?: string;
  minPrice?: number; // rupees
  maxPrice?: number;
  discounted?: boolean;
  inStock?: boolean;
  newArrivals?: boolean;
  bestSellers?: boolean;
  sort?: string;
  page?: number;
};

export const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "discount", label: "Highest discount" },
  { value: "bestselling", label: "Best selling" },
  { value: "rating", label: "Customer rating" },
];

const PAGE_SIZE = 12;

export async function queryProducts(f: ShopFilters) {
  const where: any = {
    status: "PUBLISHED",
    deletedAt: null,
    ...(f.category ? { category: { slug: f.category } } : {}),
    ...(f.collection ? { collections: { some: { collection: { slug: f.collection } } } } : {}),
    ...(f.fabric ? { fabric: { contains: f.fabric } } : {}),
    ...(f.fit ? { fit: f.fit } : {}),
    ...(f.pattern ? { pattern: f.pattern } : {}),
    ...(f.sleeve ? { sleeve: f.sleeve } : {}),
    ...(f.occasion ? { occasion: { contains: f.occasion } } : {}),
    ...(f.newArrivals ? { isNewArrival: true } : {}),
    ...(f.bestSellers ? { isBestSeller: true } : {}),
    ...(f.discounted ? { salePrice: { not: null } } : {}),
    ...(f.q ? { OR: [{ name: { contains: f.q } }, { shortDesc: { contains: f.q } }, { fabric: { contains: f.q } }] } : {}),
  };
  if (f.size || f.color || f.inStock) {
    where.variants = {
      some: {
        isActive: true,
        ...(f.size ? { size: f.size } : {}),
        ...(f.color ? { color: f.color } : {}),
        ...(f.inStock ? { stock: { gt: 0 } } : {}),
      },
    };
  }
  if (f.minPrice != null || f.maxPrice != null) {
    where.price = {
      ...(f.minPrice != null ? { gte: f.minPrice * 100 } : {}),
      ...(f.maxPrice != null ? { lte: f.maxPrice * 100 } : {}),
    };
  }

  let orderBy: any = [{ isBestSeller: "desc" }, { createdAt: "desc" }];
  switch (f.sort) {
    case "newest": orderBy = { createdAt: "desc" }; break;
    case "price-asc": orderBy = { price: "asc" }; break;
    case "price-desc": orderBy = { price: "desc" }; break;
    case "bestselling": orderBy = [{ isBestSeller: "desc" }, { createdAt: "desc" }]; break;
  }

  const page = Math.max(1, f.page ?? 1);
  const [total, products] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({
      where,
      orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        images: { where: { isPrimary: true }, take: 1 },
        variants: { where: { isActive: true }, select: { stock: true, color: true, colorHex: true, size: true } },
        reviews: { where: { isApproved: true }, select: { rating: true } },
      },
    }),
  ]);

  // Sorts Prisma can't express directly over computed fields
  let list = products;
  if (f.sort === "discount") {
    list = [...products].sort((a, b) => {
      const da = a.salePrice ? (a.price - a.salePrice) / a.price : 0;
      const dbb = b.salePrice ? (b.price - b.salePrice) / b.price : 0;
      return dbb - da;
    });
  }
  if (f.sort === "rating") {
    const avg = (p: (typeof products)[number]) =>
      p.reviews.length ? p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length : 0;
    list = [...products].sort((a, b) => avg(b) - avg(a));
  }

  return { products: list, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getSetting(key: string, fallback = ""): Promise<string> {
  const row = await db.setting.findUnique({ where: { key } });
  return row?.value ?? fallback;
}

export async function shippingFor(subtotal: number): Promise<number> {
  const freeAbove = parseInt(await getSetting("freeShippingAbove", "299900"), 10);
  const fee = parseInt(await getSetting("shippingFee", "9900"), 10);
  return subtotal >= freeAbove ? 0 : fee;
}

/** Simple pincode service: validates format & estimates delivery window by zone. */
export function checkPincode(pin: string) {
  if (!/^[1-9][0-9]{5}$/.test(pin)) return { ok: false as const, message: "Enter a valid 6-digit pincode." };
  const zone = parseInt(pin[0], 10);
  const days = zone === 4 ? "2–3" : zone <= 2 ? "4–6" : "3–5"; // Maharashtra ships fastest
  const cod = true;
  return { ok: true as const, days, cod, message: `Delivers in ${days} business days · Cash on delivery available` };
}
