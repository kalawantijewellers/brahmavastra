import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { inr } from "@/lib/money";
import { STATUS_LABELS } from "@/components/OrderTimeline";

export const dynamic = "force-dynamic";

const RANGES: [string, string, number][] = [
  ["Today", "today", 1], ["7 days", "7d", 7], ["30 days", "30d", 30], ["90 days", "90d", 90],
];

export default async function AdminDashboard({ searchParams }: { searchParams: { range?: string } }) {
  await requireAdminPage();
  const range = RANGES.find(r => r[1] === searchParams.range) ?? RANGES[2];
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (range[2] - 1));

  const [orders, customersCount, lowStock, pendingReturns, recentOrders] = await Promise.all([
    db.order.findMany({ where: { createdAt: { gte: since }, status: { not: "CANCELLED" } }, select: { total: true, status: true } }),
    db.customer.count({ where: { createdAt: { gte: since } } }),
    db.variant.findMany({
      where: { isActive: true, product: { status: "PUBLISHED", deletedAt: null } },
      include: { product: { select: { name: true, lowStockAt: true, id: true } } },
      orderBy: { stock: "asc" },
      take: 60,
    }),
    db.returnRequest.count({ where: { status: "REQUESTED" } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8, select: { id: true, number: true, status: true, total: true, shippingName: true, createdAt: true } }),
  ]);

  const revenue = orders.reduce((s, o) => s + o.total, 0);
  const aov = orders.length ? Math.round(revenue / orders.length) : 0;
  const toShip = orders.filter(o => ["PLACED", "PAYMENT_CONFIRMED", "PROCESSING", "PACKED"].includes(o.status)).length;
  const low = lowStock.filter(v => v.stock <= v.product.lowStockAt).slice(0, 8);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl">Dashboard</h1>
        <nav className="flex gap-2" aria-label="Date range">
          {RANGES.map(([label, key]) => (
            <Link key={key} href={`/admin?range=${key}`}
              className={`border px-3 py-1.5 text-xs uppercase tracking-widest2 ${key === range[1] ? "border-copper bg-copper text-ivory" : "border-ink/20 bg-white hover:border-copper"}`}>
              {label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label={`Revenue (${range[0]})`} value={inr(revenue)} />
        <Stat label="Orders" value={String(orders.length)} />
        <Stat label="Average order value" value={aov ? inr(aov) : "—"} />
        <Stat label="New customers" value={String(customersCount)} />
        <Stat label="Awaiting dispatch" value={String(toShip)} alert={toShip > 0} />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <section className="admin-card">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg">Recent orders</h2>
            <Link href="/admin/orders" className="text-xs uppercase tracking-widest2 text-copper">All orders →</Link>
          </div>
          <table className="mt-3 w-full">
            <thead><tr><th className="admin-th">Order</th><th className="admin-th">Customer</th><th className="admin-th">Status</th><th className="admin-th text-right">Total</th></tr></thead>
            <tbody className="divide-y divide-ink/10">
              {recentOrders.map(o => (
                <tr key={o.id}>
                  <td className="admin-td"><Link href={`/admin/orders/${o.id}`} className="font-medium text-copper hover:underline">{o.number}</Link></td>
                  <td className="admin-td">{o.shippingName}</td>
                  <td className="admin-td text-xs uppercase tracking-wide text-clay">{STATUS_LABELS[o.status] ?? o.status}</td>
                  <td className="admin-td text-right font-medium">{inr(o.total)}</td>
                </tr>
              ))}
              {recentOrders.length === 0 && <tr><td colSpan={4} className="admin-td text-clay">No orders yet.</td></tr>}
            </tbody>
          </table>
        </section>

        <section className="admin-card">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg">Low stock alerts</h2>
            <Link href="/admin/inventory" className="text-xs uppercase tracking-widest2 text-copper">Inventory →</Link>
          </div>
          {low.length === 0 ? (
            <p className="mt-3 text-sm text-clay">All variants healthy.</p>
          ) : (
            <table className="mt-3 w-full">
              <thead><tr><th className="admin-th">Product</th><th className="admin-th">Variant</th><th className="admin-th text-right">Stock</th></tr></thead>
              <tbody className="divide-y divide-ink/10">
                {low.map(v => (
                  <tr key={v.id}>
                    <td className="admin-td">{v.product.name}</td>
                    <td className="admin-td text-clay">{v.color} / {v.size}</td>
                    <td className={`admin-td text-right font-semibold ${v.stock === 0 ? "text-blood" : "text-copper"}`}>{v.stock}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {pendingReturns > 0 && (
            <p className="mt-4 border border-copper/40 bg-sand p-3 text-sm">
              {pendingReturns} return request{pendingReturns > 1 && "s"} awaiting review — <Link href="/admin/orders?status=RETURN_REQUESTED" className="text-copper underline">review now</Link>.
            </p>
          )}
        </section>
      </div>

      <div className="mt-6 text-right">
        <a href="/api/admin/export/orders" className="text-xs uppercase tracking-widest2 text-copper underline">Export orders CSV</a>
      </div>
    </div>
  );
}

function Stat({ label, value, alert }: { label: string; value: string; alert?: boolean }) {
  return (
    <div className={`admin-card ${alert ? "border-copper" : ""}`}>
      <p className="text-[11px] uppercase tracking-widest2 text-clay">{label}</p>
      <p className="mt-2 font-display text-2xl">{value}</p>
    </div>
  );
}
