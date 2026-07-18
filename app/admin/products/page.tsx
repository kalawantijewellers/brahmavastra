import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { inr } from "@/lib/money";
import { deleteProductAction, duplicateProductAction } from "@/app/actions/admin";

export const dynamic = "force-dynamic";

export default async function AdminProducts({ searchParams }: { searchParams: { q?: string } }) {
  await requireAdminPage();
  const q = searchParams.q ?? "";
  const products = await db.product.findMany({
    where: { deletedAt: null, ...(q ? { OR: [{ name: { contains: q } }, { sku: { contains: q } }] } : {}) },
    orderBy: { updatedAt: "desc" },
    include: { category: true, variants: { where: { isActive: true }, select: { stock: true } } },
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl">Products ({products.length})</h1>
        <Link href="/admin/products/new" className="btn-ink !py-2.5">+ New product</Link>
      </div>
      <form className="mt-4 flex max-w-sm gap-2">
        <input name="q" defaultValue={q} placeholder="Search name or SKU…" className="field !py-2" aria-label="Search products" />
        <button className="btn-ghost !px-4 !py-2">Search</button>
      </form>

      <div className="admin-card mt-5 overflow-x-auto !p-0">
        <table className="w-full min-w-[760px]">
          <thead className="bg-sand"><tr>
            <th className="admin-th">Product</th><th className="admin-th">Category</th><th className="admin-th">Price</th>
            <th className="admin-th">Stock</th><th className="admin-th">Status</th><th className="admin-th text-right">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-ink/10">
            {products.map(p => {
              const stock = p.variants.reduce((s, v) => s + v.stock, 0);
              return (
                <tr key={p.id}>
                  <td className="admin-td">
                    <Link href={`/admin/products/${p.id}`} className="font-medium text-copper hover:underline">{p.name}</Link>
                    <span className="block text-xs text-clay">{p.sku}</span>
                  </td>
                  <td className="admin-td">{p.category.name}</td>
                  <td className="admin-td">{inr(p.salePrice ?? p.price)}{p.salePrice && <span className="ml-1 text-xs text-clay line-through">{inr(p.price)}</span>}</td>
                  <td className={`admin-td font-medium ${stock <= p.lowStockAt ? "text-blood" : ""}`}>{stock}</td>
                  <td className="admin-td text-xs uppercase tracking-wide text-clay">{p.status}</td>
                  <td className="admin-td text-right">
                    <div className="flex justify-end gap-3 text-xs uppercase tracking-widest2">
                      <Link href={`/product/${p.slug}`} className="text-clay hover:text-copper">View</Link>
                      <form action={duplicateProductAction.bind(null, p.id)}><button className="text-clay hover:text-copper">Duplicate</button></form>
                      <form action={deleteProductAction.bind(null, p.id)}><button className="text-blood/80 hover:text-blood">Archive</button></form>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
