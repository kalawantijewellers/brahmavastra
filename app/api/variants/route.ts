import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { effectivePrice } from "@/lib/money";

/** Hydrates wishlist/cart items from variant ids. */
export async function GET(req: NextRequest) {
  const ids = (req.nextUrl.searchParams.get("ids") ?? "").split(",").filter(Boolean).slice(0, 100);
  if (!ids.length) return NextResponse.json({ variants: [] });
  const variants = await db.variant.findMany({
    where: { id: { in: ids } },
    include: { product: { include: { images: { where: { isPrimary: true }, take: 1 } } } },
  });
  return NextResponse.json({
    variants: variants.map(v => ({
      id: v.id, color: v.color, size: v.size, stock: v.stock - v.reserved,
      price: v.priceOverride ?? effectivePrice(v.product),
      regularPrice: v.product.price,
      name: v.product.name, slug: v.product.slug,
      image: v.product.images[0]?.url ?? "",
      available: v.isActive && v.product.status === "PUBLISHED",
    })),
  });
}
