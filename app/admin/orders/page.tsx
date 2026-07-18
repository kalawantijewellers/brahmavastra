import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { inr } from "@/lib/money";
import { STATUS_LABELS } from "@/components/OrderTimeline";

export const dynamic = "force-dynamic";

const FILTERS = ["ALL", "PLACED", "PROCESSING", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED", "RETURN_REQUESTED"];

export default async function AdminOrders({ searchParams }: { searchParams: { status?: string; q?: string } }) {
  await requireAdminPage();
  const status = searchParams.status && searchParams.status !== "ALL" ? searchParams.status : undefined;
  const q = searchParams.q ?? "";
  const orders = await db.order.findMany({
    where: {
      ...(status ? { status: status as any } : {}),
      ...(q ? { OR: [{ number: { contains: q } }, { shippingName: { contains: q } }, { shippingPhone: { contains: q } }] } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: { items: { select: { quantity: true } } },
    take: 200,
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl">Orders ({orders.length})</h1>
        <a href="/api/admin/export/orders" className="text-xs uppercase tracking-widest2 text-copper underline">Export CSV</a>
      </div>

      <nav className="mt-4 flex flex-wrap gap-2" aria-label="Status filter">
        {FILTERS.map(f => (
          <Link key={f} href={f === "ALL" ? "/admin/orders" : `/admin/orders?status=${f}`}
            className={`border px-3 py-1.5 text-xs uppercase tracking-widest2 ${(searchParams.status ?? "ALL") === f ? "border-copper bg-copper text-ivory" : "border-ink/20 bg-white hover:border-copper"}`}>
            {STATUS_LABELS[f] ?? "All"}
          </Link>
        ))}
      </nav>
      <form className="mt-4 flex max-w-sm gap-2">
        <input name="q" defaultValue={q} placeholder="Order no, name or phone…" className="field !py-2" aria-label="Search orders" />
        <button className="btn-ghost !px-4 !py-2">Search</button>
      </form>

      <div className="admin-card mt-5 overflow-x-auto !p-0">
        <table className="w-full min-w-[820px]">
          <thead className="bg-sand"><tr>
            <th className="admin-th">Order</th><th className="admin-th">Date</th><th className="admin-th">Customer</th>
            <th className="admin-th">Items</th><th className="admin-th">Payment</th><th className="admin-th">Status</th><th className="admin-th text-right">Total</th>
          </tr></thead>
          <tbody className="divide-y divide-ink/10">
            {orders.map(o => (
              <tr key={o.id}>
                <td className="admin-td"><Link href={`/admin/orders/${o.id}`} className="font-medium text-copper hover:underline">{o.number}</Link></td>
                <td className="admin-td text-xs text-clay">{o.createdAt.toLocaleDateString("en-IN", { dateStyle: "medium" })}</td>
                <td className="admin-td">{o.shippingName}<span className="block text-xs text-clay">{o.shippingCity}</span></td>
                <td className="admin-td">{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                <td className="admin-td text-xs">{o.paymentMethod}<span className={`block ${o.paymentStatus === "PAID" ? "text-copper" : "text-clay"}`}>{o.paymentStatus}</span></td>
                <td className="admin-td text-xs uppercase tracking-wide text-clay">{STATUS_LABELS[o.status] ?? o.status}</td>
                <td className="admin-td text-right font-medium">{inr(o.total)}</td>
              </tr>
            ))}
            {orders.length === 0 && <tr><td colSpan={7} className="admin-td text-clay">No orders match.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
