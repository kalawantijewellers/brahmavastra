import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { CategoryForm } from "@/components/admin/AdminForms";

export const dynamic = "force-dynamic";

export default async function AdminCategories() {
  await requireAdminPage();
  const categories = await db.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: true } } },
  });

  return (
    <div>
      <h1 className="font-display text-3xl">Categories</h1>
      <div className="mt-5 space-y-4">
        {categories.map(c => (
          <details key={c.id} className="admin-card">
            <summary className="flex cursor-pointer list-none items-center justify-between">
              <span className="font-medium">{c.name} <span className="text-xs text-clay">/{c.slug} · {c._count.products} products {c.isActive ? "" : "· inactive"}</span></span>
              <span className="text-copper">Edit</span>
            </summary>
            <div className="mt-4"><CategoryForm category={c} /></div>
          </details>
        ))}
      </div>
      <h2 className="mt-10 font-display text-xl">Add category</h2>
      <div className="mt-3"><CategoryForm /></div>
    </div>
  );
}
