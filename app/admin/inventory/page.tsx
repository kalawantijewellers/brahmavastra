import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { StockAdjustForm } from "@/components/admin/AdminForms";

export const dynamic = "force-dynamic";

export default async function AdminInventory({ searchParams }: { searchParams: { q?: string } }) {
  await requireAdminPage();
  const q = searchParams.q ?? "";
  const [variants, movements] = await Promise.all([
    db.variant.findMany({
      where: {
        isActive: true,
        product: { deletedAt: null, ...(q ? { name: { contains: q } } : {}) },
      },
      include: { product: { select: { name: true, lowStockAt: true } } },
      orderBy: [{ stock: "asc" }],
    }),
    db.inventoryMovement.findMany({
      orderBy: { createdAt: "desc" }, take: 15,
      include: { variant: { include: { product: { select: { name: true } } } } },
    }),
  ]);

  return (
    <div>
      <h1 className="font-display text-3xl">Inventory</h1>
      <form className="mt-4 flex max-w-sm gap-2">
        <input name="q" defaultValue={q} placeholder="Filter by product name…" className="field !py-2" aria-label="Filter inventory" />
        <button className="btn-ghost !px-4 !py-2">Filter</button>
      </form>

      <div className="admin-card mt-5 overflow-x-auto !p-0">
        <table className="w-full min-w-[860px]">
          <thead className="bg-sand"><tr>
            <th className="admin-th">Product</th><th className="admin-th">Variant</th><th className="admin-th">SKU</th>
            <th className="admin-th">Stock</th><th className="admin-th">Adjust</th>
          </tr></thead>
          <tbody className="divide-y divide-ink/10">
            {variants.map(v => (
              <tr key={v.id} className={v.stock <= v.product.lowStockAt ? "bg-blood/5" : ""}>
                <td className="admin-td font-medium">{v.product.name}</td>
                <td className="admin-td text-clay">{v.color} / {v.size}</td>
                <td className="admin-td text-xs text-clay">{v.sku}</td>
                <td className={`admin-td font-semibold ${v.stock === 0 ? "text-blood" : v.stock <= v.product.lowStockAt ? "text-copper" : ""}`}>{v.stock}</td>
                <td className="admin-td"><StockAdjustForm variantId={v.id} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="admin-card mt-8">
        <h2 className="font-display text-lg">Recent stock movements</h2>
        <table className="mt-3 w-full">
          <thead><tr><th className="admin-th">When</th><th className="admin-th">Variant</th><th className="admin-th">Change</th><th className="admin-th">Reason</th><th className="admin-th">Note</th></tr></thead>
          <tbody className="divide-y divide-ink/10">
            {movements.map(m => (
              <tr key={m.id}>
                <td className="admin-td text-xs text-clay">{m.createdAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</td>
                <td className="admin-td">{m.variant.product.name} · {m.variant.color}/{m.variant.size}</td>
                <td className={`admin-td font-semibold ${m.change < 0 ? "text-blood" : "text-copper"}`}>{m.change > 0 ? `+${m.change}` : m.change}</td>
                <td className="admin-td text-xs uppercase tracking-wide text-clay">{m.reason}</td>
                <td className="admin-td text-sm text-clay">{m.note}</td>
              </tr>
            ))}
            {movements.length === 0 && <tr><td colSpan={5} className="admin-td text-clay">No movements yet.</td></tr>}
          </tbody>
        </table>
      </section>
    </div>
  );
}
