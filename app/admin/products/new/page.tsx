import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { ProductForm } from "@/components/admin/AdminForms";

export const dynamic = "force-dynamic";

export default async function NewProduct() {
  await requireAdminPage();
  const [categories, sizeCharts] = await Promise.all([
    db.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    db.sizeChart.findMany({ select: { id: true, name: true } }),
  ]);
  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-3xl">New product</h1>
      <div className="mt-6">
        <ProductForm data={{ values: {}, variants: [], categories, sizeCharts }} />
      </div>
    </div>
  );
}
