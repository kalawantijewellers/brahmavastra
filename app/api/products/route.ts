import { NextRequest, NextResponse } from "next/server";
import { queryProducts } from "@/lib/shop";

/** Public JSON product listing (used for integrations / headless clients). */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const { products, total, page, pages } = await queryProducts({
    category: sp.get("category") ?? undefined,
    q: sp.get("q") ?? undefined,
    sort: sp.get("sort") ?? undefined,
    page: sp.get("page") ? parseInt(sp.get("page")!, 10) : 1,
  });
  return NextResponse.json({
    total, page, pages,
    products: products.map(p => ({
      id: p.id, name: p.name, slug: p.slug, price: p.price, salePrice: p.salePrice,
      image: p.images[0]?.url ?? "",
    })),
  });
}
