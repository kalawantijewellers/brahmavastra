import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { ProductForm } from "@/components/admin/AdminForms";

export const dynamic = "force-dynamic";

export default async function EditProduct({ params }: { params: { id: string } }) {
  await requireAdminPage();
  const [p, categories, sizeCharts] = await Promise.all([
    db.product.findUnique({ where: { id: params.id }, include: { variants: { where: { isActive: true } }, images: { where: { isPrimary: true }, take: 1 } } }),
    db.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    db.sizeChart.findMany({ select: { id: true, name: true } }),
  ]);
  if (!p) notFound();

  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-3xl">Edit: {p.name}</h1>
      <div className="mt-6">
        <ProductForm data={{
          id: p.id,
          values: {
            name: p.name, slug: p.slug, sku: p.sku, categoryId: p.categoryId,
            price: p.price / 100, salePrice: p.salePrice ? p.salePrice / 100 : "",
            taxRate: p.taxRate, hsnCode: p.hsnCode, shortDesc: p.shortDesc, description: p.description,
            fabric: p.fabric, composition: p.composition, gsm: p.gsm ?? "", fit: p.fit, pattern: p.pattern,
            sleeve: p.sleeve, collar: p.collar, waistType: p.waistType, occasion: p.occasion, washCare: p.washCare,
            status: p.status, badge: p.badge, lowStockAt: p.lowStockAt, sizeChartId: p.sizeChartId ?? "",
            seoTitle: p.seoTitle, seoDesc: p.seoDesc, imageUrl: p.images[0]?.url ?? "",
            isNewArrival: p.isNewArrival, isBestSeller: p.isBestSeller,
          } as any,
          variants: p.variants.map(v => ({ color: v.color, hex: v.colorHex, size: v.size, stock: v.stock, sku: v.sku })),
          categories, sizeCharts,
        }} />
      </div>
    </div>
  );
}
