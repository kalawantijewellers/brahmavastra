import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { inr } from "@/lib/money";
import { OrderTimeline } from "@/components/OrderTimeline";

export const dynamic = "force-dynamic";
export const metadata = { title: "Order confirmed" };

export default async function OrderPage({ params }: { params: { id: string } }) {
  const order = await db.order.findUnique({
    where: { id: params.id },
    include: { items: true, events: { orderBy: { createdAt: "asc" } } },
  });
  if (!order) notFound();

  return (
    <div className="mx-auto max-w-4xl px-6 py-16 lg:px-8">
      <div className="text-center">
        <p className="eyebrow">Namaste, and thank you</p>
        <h1 className="display mt-2 text-4xl md:text-5xl">Your order is confirmed</h1>
        <p className="mt-3 font-serifalt text-xl italic text-clay">
          Order <span className="not-italic font-body font-semibold text-ink">{order.number}</span> — a confirmation email is on its way.
        </p>
        {order.paymentMethod !== "COD" && order.paymentStatus === "PENDING" && (
          <p className="mx-auto mt-4 max-w-lg border border-copper/40 bg-sand p-3 text-sm">
            Online payment is pending — once the payment gateway is configured, payment happens right here. Your order is safely recorded.
          </p>
        )}
      </div>

      <div className="mt-12 grid gap-10 md:grid-cols-2">
        <section className="border border-ink/10 bg-white/60 p-6">
          <h2 className="font-display text-lg">Items</h2>
          <div className="mt-4 space-y-3">
            {order.items.map(i => (
              <div key={i.id} className="flex justify-between gap-3 text-sm">
                <span>{i.productName} · {i.color} / {i.size} × {i.quantity}</span>
                <span className="font-medium">{inr(i.unitPrice * i.quantity)}</span>
              </div>
            ))}
          </div>
          <dl className="mt-4 space-y-1.5 border-t border-ink/10 pt-4 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(order.subtotal)}</dd></div>
            {order.discount > 0 && <div className="flex justify-between text-copper"><dt>Discount</dt><dd>− {inr(order.discount)}</dd></div>}
            <div className="flex justify-between"><dt>Shipping</dt><dd>{order.shippingFee === 0 ? "Free" : inr(order.shippingFee)}</dd></div>
            <div className="flex justify-between text-clay"><dt>Included GST</dt><dd>{inr(order.tax)}</dd></div>
            <div className="flex justify-between border-t border-ink/10 pt-2 font-display text-lg"><dt>Total</dt><dd>{inr(order.total)}</dd></div>
            <div className="flex justify-between text-clay"><dt>Payment</dt><dd>{order.paymentMethod} · {order.paymentStatus}</dd></div>
          </dl>
        </section>

        <section>
          <div className="border border-ink/10 bg-white/60 p-6">
            <h2 className="font-display text-lg">Delivering to</h2>
            <address className="mt-3 text-sm not-italic text-ink/80">
              {order.shippingName}<br />
              {order.shippingLine1}{order.shippingLine2 && <>, {order.shippingLine2}</>}<br />
              {order.shippingCity}, {order.shippingState} — {order.shippingPin}<br />
              {order.shippingPhone}
            </address>
          </div>
          <div className="mt-6 border border-ink/10 bg-white/60 p-6">
            <h2 className="font-display text-lg">Progress</h2>
            <div className="mt-4"><OrderTimeline events={order.events} /></div>
          </div>
        </section>
      </div>

      <div className="mt-12 flex flex-wrap justify-center gap-3">
        <Link href="/shop" className="btn-ink">Continue shopping</Link>
        <Link href="/account" className="btn-ghost">Track in your account</Link>
      </div>
    </div>
  );
}
