"use client";

import Link from "next/link";
import { useCart } from "@/components/CartContext";
import { inr } from "@/lib/money";

export default function CartPage() {
  const cart = useCart();
  const savings = cart.items.reduce((s, i) => s + (i.meta.regularPrice - i.meta.unitPrice) * i.quantity, 0);

  return (
    <div className="mx-auto max-w-5xl px-6 py-12 lg:px-8">
      <p className="eyebrow">Your selection</p>
      <h1 className="display mt-2 text-4xl">Shopping bag</h1>

      {cart.items.length === 0 ? (
        <div className="py-24 text-center">
          <p className="font-serifalt text-2xl italic text-clay">Your bag is empty.</p>
          <Link href="/shop" className="btn-ink mt-6">Continue shopping</Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_320px]">
          <div className="divide-y divide-ink/10 border-y border-ink/10">
            {cart.items.map(item => (
              <div key={item.variantId} className="flex gap-5 py-5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <Link href={`/product/${item.meta.slug}`}>
                  <img src={item.meta.image} alt={item.meta.name} className="h-32 w-24 bg-sand object-cover" />
                </Link>
                <div className="flex-1">
                  <Link href={`/product/${item.meta.slug}`} className="font-display text-lg hover:text-copper">{item.meta.name}</Link>
                  <p className="text-sm text-clay">{item.meta.color} · Size {item.meta.size}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <button onClick={() => cart.setQty(item.variantId, item.quantity - 1)} className="h-8 w-8 border border-ink/20" aria-label="Decrease quantity">−</button>
                    <span aria-live="polite">{item.quantity}</span>
                    <button onClick={() => cart.setQty(item.variantId, item.quantity + 1)} className="h-8 w-8 border border-ink/20" aria-label="Increase quantity">+</button>
                    <button onClick={() => cart.remove(item.variantId)} className="ml-4 text-xs uppercase tracking-widest2 text-clay underline">Remove</button>
                  </div>
                  {item.quantity >= item.meta.maxQty && (
                    <p className="mt-2 text-xs text-blood">Maximum available stock reached.</p>
                  )}
                </div>
                <p className="font-semibold">{inr(item.meta.unitPrice * item.quantity)}</p>
              </div>
            ))}
          </div>

          <aside className="h-fit border border-ink/10 bg-white/60 p-6">
            <h2 className="font-display text-lg">Summary</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-semibold">{inr(cart.subtotal)}</dd></div>
              {savings > 0 && <div className="flex justify-between text-copper"><dt>You save</dt><dd>{inr(savings)}</dd></div>}
              <div className="flex justify-between text-clay"><dt>Shipping & coupons</dt><dd>at checkout</dd></div>
            </dl>
            <div className="stitch my-5" />
            <Link href="/checkout" className="btn-ink w-full">Checkout securely</Link>
            <Link href="/shop" className="btn-ghost mt-2 w-full">Continue shopping</Link>
            <p className="mt-4 text-center text-[11px] uppercase tracking-widest2 text-clay">COD · UPI · Cards · 7-day exchange</p>
          </aside>
        </div>
      )}
    </div>
  );
}
