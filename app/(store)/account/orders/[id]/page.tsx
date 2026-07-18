import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCustomer } from "@/lib/auth";
import { inr } from "@/lib/money";
import { OrderTimeline, STATUS_LABELS } from "@/components/OrderTimeline";
import { CancelOrder, ReturnRequestForm } from "@/components/OrderActions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Order details" };

export default async function CustomerOrderPage({ params }: { params: { id: string } }) {
  const customer = await getCustomer();
  if (!customer) redirect(`/login?next=/account/orders/${params.id}`);

  const order = await db.order.findFirst({
    where: { id: params.id, customerId: customer.id },
    include: { items: true, events: { orderBy: { createdAt: "asc" } }, returns: true },
  });
  if (!order) notFound();

  const cancellable = ["PLACED", "PAYMENT_CONFIRMED", "PROCESSING"].includes(order.status);
  const returnable = order.status === "DELIVERED";

  return (
    <div className="mx-auto max-w-5xl px-6 py-12 lg:px-8">
      <Link href="/account" className="text-xs uppercase tracking-widest2 text-clay hover:text-copper">← All orders</Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-3xl md:text-4xl">{order.number}</h1>
        <span className="bg-sand px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest2">
          {STATUS_LABELS[order.status] ?? order.status}
        </span>
      </div>

      {(order.courier || order.trackingNumber) && (
        <div className="mt-6 border border-copper/40 bg-sand p-4 text-sm">
          <p><strong>Courier:</strong> {order.courier || "—"} · <strong>AWB:</strong> {order.trackingNumber || "—"}</p>
          {order.trackingUrl && (
            <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-copper underline">
              Track with courier →
            </a>
          )}
        </div>
      )}

      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <section className="border border-ink/10 bg-white/60 p-6">
          <h2 className="font-display text-lg">Items & payment</h2>
          <div className="mt-4 space-y-3 text-sm">
            {order.items.map(i => (
              <div key={i.id} className="flex justify-between gap-3">
                <span>{i.productName} · {i.color} / {i.size} × {i.quantity}</span>
                <span className="font-medium">{inr(i.unitPrice * i.quantity)}</span>
              </div>
            ))}
          </div>
          <dl className="mt-4 space-y-1.5 border-t border-ink/10 pt-4 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(order.subtotal)}</dd></div>
            {order.discount > 0 && <div className="flex justify-between text-copper"><dt>Discount</dt><dd>− {inr(order.discount)}</dd></div>}
            <div className="flex justify-between"><dt>Shipping</dt><dd>{order.shippingFee === 0 ? "Free" : inr(order.shippingFee)}</dd></div>
            <div className="flex justify-between border-t border-ink/10 pt-2 font-display text-lg"><dt>Total</dt><dd>{inr(order.total)}</dd></div>
            <div className="flex justify-between text-clay"><dt>Payment</dt><dd>{order.paymentMethod} · {order.paymentStatus}</dd></div>
          </dl>
          <address className="mt-5 border-t border-ink/10 pt-4 text-sm not-italic text-ink/75">
            <strong className="text-ink">Delivery:</strong> {order.shippingName}, {order.shippingLine1}
            {order.shippingLine2 && `, ${order.shippingLine2}`}, {order.shippingCity}, {order.shippingState} — {order.shippingPin}
          </address>
        </section>

        <section>
          <div className="border border-ink/10 bg-white/60 p-6">
            <h2 className="font-display text-lg">Progress</h2>
            <div className="mt-4"><OrderTimeline events={order.events} /></div>
          </div>

          {order.returns.length > 0 && (
            <div className="mt-6 border border-ink/10 bg-white/60 p-6 text-sm">
              <h2 className="font-display text-lg">Return request</h2>
              {order.returns.map(r => (
                <p key={r.id} className="mt-2">{r.kind} · {r.reason} — <strong>{r.status.replaceAll("_", " ")}</strong></p>
              ))}
            </div>
          )}

          {cancellable && <div className="mt-6"><CancelOrder orderId={order.id} /></div>}
          {returnable && <div className="mt-6"><ReturnRequestForm orderId={order.id} /></div>}
        </section>
      </div>
    </div>
  );
}
