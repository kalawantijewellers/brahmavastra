import type { MetadataRoute } from "next";
import { db } from "@/lib/db";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const staticPages = ["", "/shop", "/about", "/contact", "/size-guide",
    "/policies/shipping", "/policies/returns", "/policies/refund", "/policies/cancellation",
    "/policies/privacy", "/policies/terms", "/policies/faq", "/policies/fabric-care"];

  let products: { slug: string; updatedAt?: Date }[] = [];
  let categories: { slug: string }[] = [];

  try {
    const res = await Promise.all([
      db.product.findMany({ where: { status: "PUBLISHED", deletedAt: null }, select: { slug: true, updatedAt: true } }),
      db.category.findMany({ where: { isActive: true }, select: { slug: true } }),
    ]);
    products = res[0] ?? [];
    categories = res[1] ?? [];
  } catch (err) {
    // If the DB is unreachable during build/prerender, fall back to static pages only.
    // This prevents build-time failures when DATABASE_URL isn't available.
    // eslint-disable-next-line no-console
    console.error("Sitemap DB fetch failed during build:", err);
  }

  return [
    ...staticPages.map(p => ({ url: `${base}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.6 })),
    ...categories.map(c => ({ url: `${base}/shop?category=${c.slug}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...products.map(p => ({ url: `${base}/product/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "weekly" as const, priority: 0.9 })),
  ];
}
