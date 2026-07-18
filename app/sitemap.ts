import type { MetadataRoute } from "next";
import { db } from "@/lib/db";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const [products, categories] = await Promise.all([
    db.product.findMany({ where: { status: "PUBLISHED", deletedAt: null }, select: { slug: true, updatedAt: true } }),
    db.category.findMany({ where: { isActive: true }, select: { slug: true } }),
  ]);
  const staticPages = ["", "/shop", "/about", "/contact", "/size-guide",
    "/policies/shipping", "/policies/returns", "/policies/refund", "/policies/cancellation",
    "/policies/privacy", "/policies/terms", "/policies/faq", "/policies/fabric-care"];
  return [
    ...staticPages.map(p => ({ url: `${base}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.6 })),
    ...categories.map(c => ({ url: `${base}/shop?category=${c.slug}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...products.map(p => ({ url: `${base}/product/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "weekly" as const, priority: 0.9 })),
  ];
}
