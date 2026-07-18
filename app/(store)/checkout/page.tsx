"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/CartContext";
import { inr } from "@/lib/money";
import { priceCart, placeOrderAction } from "@/app/actions/checkout";

type Priced = Awaited<ReturnType<typeof priceCart>>;

export default function CheckoutPage() {
  const cart = useCart();
  const router = useRouter();
  const [priced, setPriced] = useState<Priced | null>(null);
  const [coupon, setCoupon] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [error, setError] = useState("");
  const [placing, startPlacing] = useTransition();

  const lines = cart.items.map(i => ({ variantId: i.variantId, quantity: i.quantity }));

  useEffect(() => {
    let live = true;
    if (!cart.items.length) { setPriced(null); return; }
    priceCart(lines, appliedCoupon || undefined).then(p => live && setPriced(p));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(lines), appliedCoupon]);

  function submit(formData: FormData) {
    setError("");
    startPlacing(async () => {
      const result = await placeOrderAction(lines, appliedCoupon, formData);
      if (result.error) { setError(result.error); window.scrollTo({ top: 0 }); }
      else if (result.orderId) { cart.clear(); router.push(`/order/${result.orderId}`); }
    });
  }

  if (!cart.items.length) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h1 className="display text-4xl">Checkout</h1>
        <p className="mt-4 font-serifalt text-xl italic text-clay">Your bag is empty.</p>
        <Link href="/shop" className="btn-ink mt-6">Browse the collection</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 lg:px-8">
      <p className="eyebrow">Almost there</p>
      <h1 className="display mt-2 text-4xl">Checkout</h1>
      {error && <p role="alert" className="mt-4 border border-blood/40 bg-blood/10 p-3 text-sm text-blood">{error}</p>}

      <form action={submit} className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <fieldset>
            <legend className="font-display text-xl">Contact</legend>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Email" name="email" type="email" required autoComplete="email" />
              <Field label="Mobile number" name="phone" required inputMode="numeric" autoComplete="tel" placeholder="10-digit number" />
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-display text-xl">Delivery address</legend>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Full name" name="name" required autoComplete="name" className="sm:col-span-2" />
              <Field label="Address line 1" name="line1" required autoComplete="address-line1" className="sm:col-span-2" />
              <Field label="Address line 2 (optional)" name="line2" autoComplete="address-line2" className="sm:col-span-2" />
              <Field label="City" name="city" required autoComplete="address-level2" />
              <Field label="State" name="state" required autoComplete="address-level1" />
              <Field label="Pincode" name="pincode" required inputMode="numeric" maxLength={6} autoComplete="postal-code" />
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-display text-xl">Payment method</legend>
            <div className="mt-4 space-y-3">
              <PayOption value="COD" title="Cash on delivery" desc="Pay in cash or UPI when your order arrives." defaultChecked />
              <PayOption value="RAZORPAY" title="UPI / Cards / Netbanking (Razorpay)" desc="Requires Razorpay keys — see README. Order is recorded as payment-pending in dev." />
              <PayOption value="STRIPE" title="International cards (Stripe)" desc="Requires Stripe keys — see README. Order is recorded as payment-pending in dev." />
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-display text-xl">Notes (optional)</legend>
            <div className="mt-4 grid gap-4">
              <div><label className="label" htmlFor="orderNote">Order note</label><textarea id="orderNote" name="orderNote" rows={2} className="field" /></div>
              <div><label className="label" htmlFor="giftMessage">Gift message</label><textarea id="giftMessage" name="giftMessage" rows={2} className="field" /></div>
            </div>
          </fieldset>

          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="terms" required className="mt-1" />
            <span>I agree to the <Link href="/policies/terms" className="underline">terms & conditions</Link> and <Link href="/policies/privacy" className="underline">privacy policy</Link>.</span>
          </label>
        </div>

        {/* Summary */}
        <aside className="h-fit border border-ink/10 bg-white/60 p-6 lg:sticky lg:top-24">
          <h2 className="font-display text-lg">Order summary</h2>
          <div className="mt-4 max-h-64 space-y-3 overflow-y-auto">
            {(priced?.items ?? cart.items.map(i => ({
              variantId: i.variantId, name: i.meta.name, color: i.meta.color, size: i.meta.size,
              quantity: i.quantity, unitPrice: i.meta.unitPrice, image: i.meta.image,
            }))).map((i: any) => (
              <div key={i.variantId} className="flex items-center gap-3 text-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={i.image} alt="" className="h-14 w-11 bg-sand object-cover" />
                <div className="flex-1">
                  <p className="font-medium leading-tight">{i.name}</p>
                  <p className="text-xs text-clay">{i.color} · {i.size} · Qty {i.quantity}</p>
                </div>
                <span>{inr(i.unitPrice * i.quantity)}</span>
              </div>
            ))}
          </div>

          <div className="mt-5 flex gap-2">
            <input value={coupon} onChange={e => setCoupon(e.target.value)} placeholder="Coupon code" className="field uppercase" aria-label="Coupon code" />
            <button type="button" onClick={() => setAppliedCoupon(coupon.trim())} className="btn-ghost">Apply</button>
          </div>
          {priced?.couponError && appliedCoupon && <p role="alert" className="mt-2 text-xs text-blood">{priced.couponError}</p>}
          {priced && !priced.couponError && appliedCoupon && priced.discount + (priced.shippingFee === 0 ? 1 : 0) > 0 && (
            <p role="status" className="mt-2 text-xs text-copper">Coupon {appliedCoupon.toUpperCase()} applied.</p>
          )}

          <dl className="mt-5 space-y-2 border-t border-ink/10 pt-4 text-sm">
            <Row k="Subtotal" v={priced ? inr(priced.subtotal) : "…"} />
            {priced && priced.savings > 0 && <Row k="Sale savings" v={`− ${inr(priced.savings)}`} accent />}
            {priced && priced.discount > 0 && <Row k="Coupon discount" v={`− ${inr(priced.discount)}`} accent />}
            <Row k="Shipping" v={priced ? (priced.shippingFee === 0 ? "Free" : inr(priced.shippingFee)) : "…"} />
            {priced && <Row k="Included GST" v={inr(priced.tax)} muted />}
          </dl>
          <div className="mt-4 flex justify-between border-t border-ink/10 pt-4 font-display text-xl">
            <span>Total</span><span>{priced ? inr(priced.total) : "…"}</span>
          </div>

          <button type="submit" disabled={placing || !priced} className="btn-ink mt-6 w-full disabled:opacity-50" aria-busy={placing}>
            {placing ? "Placing order…" : "Place order"}
          </button>
          <p className="mt-3 text-center text-[11px] uppercase tracking-widest2 text-clay">Prices verified securely on our servers</p>
        </aside>
      </form>
    </div>
  );
}

function Field({ label, name, className = "", ...rest }: any) {
  return (
    <div className={className}>
      <label className="label" htmlFor={`f-${name}`}>{label}</label>
      <input id={`f-${name}`} name={name} className="field" {...rest} />
    </div>
  );
}

function PayOption({ value, title, desc, defaultChecked }: { value: string; title: string; desc: string; defaultChecked?: boolean }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 border border-ink/15 bg-white/50 p-4 has-[:checked]:border-copper">
      <input type="radio" name="paymentMethod" value={value} defaultChecked={defaultChecked} className="mt-1" />
      <span>
        <span className="block font-medium">{title}</span>
        <span className="block text-xs text-clay">{desc}</span>
      </span>
    </label>
  );
}

function Row({ k, v, accent, muted }: { k: string; v: string; accent?: boolean; muted?: boolean }) {
  return (
    <div className={`flex justify-between ${accent ? "text-copper" : ""} ${muted ? "text-clay" : ""}`}>
      <dt>{k}</dt><dd>{v}</dd>
    </div>
  );
}
