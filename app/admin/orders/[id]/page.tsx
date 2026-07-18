import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { inr } from "@/lib/money";
import { OrderTimeline, STATUS_LABELS } from "@/components/OrderTimeline";
import { OrderUpdateForm } from "@/components/admin/AdminForms";
import { updateReturnAction } from "@/app/actions/admin";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetail({ params }: { params: { id: string } }) {
  await requireAdminPage();
  const order = await db.order.findUnique({
    where: { id: params.id },
    include: {
      items: true,
      events: { orderBy: { createdAt: "asc" } },
      returns: { orderBy: { createdAt: "desc" } },
      customer: { select: { email: true, name: true } },
      customer: { select: { email: true, name: true } },
      coupon: { select: { code: true } },
    },
  });
  if (!order) notFound();

  return (
    <div>
      <Link href="/admin/orders" className="text-xs uppercase tracking-widest2 text-clay hover:text-copper">← All orders</Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl">{order.number}</h1>
        <span className="bg-sand px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest2">{STATUS_LABELS[order.status] ?? order.status}</span>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        {/* Items + customer */}
        <section className="admin-card xl:col-span-2">
          <h2 className="font-display text-lg">Items</h2>
          <table className="mt-3 w-full">
            <thead><tr><th className="admin-th">Item</th><th className="admin-th">SKU</th><th className="admin-th">Qty</th><th className="admin-th text-right">Amount</th></tr></thead>
            <tbody className="divide-y divide-ink/10">
              {order.items.map(i => (
                <tr key={i.id}>
                  <td className="admin-td">{i.productName}<span className="block text-xs text-clay">{i.color} / {i.size}</span></td>
                  <td className="admin-td text-xs text-clay">{i.sku}</td>
                  <td className="admin-td">{i.quantity}</td>
                  <td className="admin-td text-right">{inr(i.unitPrice * i.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="ml-auto mt-4 max-w-xs space-y-1.5 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(order.subtotal)}</dd></div>
            {order.discount > 0 && <div className="flex justify-between text-copper"><dt>Discount {order.coupon && `(${order.coupon.code})`}</dt><dd>− {inr(order.discount)}</dd></div>}
            <div className="flex justify-between"><dt>Shipping</dt><dd>{order.shippingFee === 0 ? "Free" : inr(order.shippingFee)}</dd></div>
            <div className="flex justify-between text-clay"><dt>Included GST</dt><dd>{inr(order.tax)}</dd></div>
            <div className="flex justify-between border-t border-ink/10 pt-2 font-display text-lg"><dt>Total</dt><dd>{inr(order.total)}</dd></div>
          </dl>

          <div className="mt-6 grid gap-4 border-t border-ink/10 pt-5 text-sm sm:grid-cols-2">
            <div>
              <p className="eyebrow mb-1">Customer</p>
              <p>{order.shippingName}</p>
              <p className="text-clay">{order.customer?.email ?? order.guestEmail}</p>
              <p className="text-clay">{order.shippingPhone}</p>
            </div>
            <div>
              <p className="eyebrow mb-1">Delivery address</p>
              <p className="text-ink/80">{order.shippingLine1}{order.shippingLine2 && `, ${order.shippingLine2}`}, {order.shippingCity}, {order.shippingState} — {order.shippingPin}</p>
            </div>
            {order.orderNote && <div><p className="eyebrow mb-1">Order note</p><p className="text-ink/80">{order.orderNote}</p></div>}
            {order.giftMessage && <div><p className="eyebrow mb-1">Gift message</p><p className="text-ink/80">{order.giftMessage}</p></div>}
          </div>

          {order.returns.length > 0 && (
            <div className="mt-6 border-t border-ink/10 pt-5">
              <p className="eyebrow mb-2">Return requests</p>
              {order.returns.map(r => (
                <div key={r.id} className="mb-3 border border-ink/10 bg-sand/60 p-4 text-sm">
                  <p><strong>{r.kind}</strong> · {r.reason} — status: <strong>{r.status.replaceAll("_", " ")}</strong></p>
                  {r.detail && <p className="mt-1 text-clay">{r.detail}</p>}
                  {r.status === "REQUESTED" && (
                    <div className="mt-3 flex gap-2">
                      <form action={updateReturnAction.bind(null, r.id, "APPROVED")}><button className="btn-ink !px-4 !py-2">Approve</button></form>
                      <form action={updateReturnAction.bind(null, r.id, "REJECTED")}><button className="btn-ghost !px-4 !py-2">Reject</button></form>
                    </div>
                  )}
                  {r.status === "APPROVED" && (
                    <div className="mt-3 flex gap-2">
                      <form action={updateReturnAction.bind(null, r.id, "PICKUP_SCHEDULED")}><button className="btn-ghost !px-4 !py-2">Mark pickup scheduled</button></form>
                      <form action={updateReturnAction.bind(null, r.id, "COMPLETED")}><button className="btn-ink !px-4 !py-2">Mark completed</button></form>
                    </div>
                  )}
                  {r.status === "PICKUP_SCHEDULED" && (
                    <div className="mt-3">
                      <form action={updateReturnAction.bind(null, r.id, "COMPLETED")}><button className="btn-ink !px-4 !py-2">Mark completed & restock</button></form>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Update + timeline */}
        <div className="space-y-6">
          <section className="admin-card">
            <h2 className="font-display text-lg">Update order</h2>
            <div className="mt-4">
              <OrderUpdateForm order={{
                id: order.id, status: order.status, paymentStatus: order.paymentStatus,
                courier: order.courier ?? "", trackingNumber: order.trackingNumber ?? "",
                trackingUrl: order.trackingUrl ?? "", internalNote: order.internalNote ?? "",
              }} />
            </div>
          </section>
          <section className="admin-card">
            <h2 className="font-display text-lg">Timeline</h2>
            <div className="mt-4"><OrderTimeline events={order.events} /></div>
          </section>
        </div>
      </div>
    </div>
  );
}
