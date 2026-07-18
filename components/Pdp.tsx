"use client";

import { useMemo, useState } from "react";
import { useFormState } from "react-dom";
import { useCart } from "./CartContext";
import { inr } from "@/lib/money";
import { FormButton } from "./FormButton";
import { submitReviewAction } from "@/app/actions/orders";

export type PdpVariant = {
  id: string; color: string; colorHex: string; size: string;
  stock: number; price: number; regularPrice: number;
};

export function AddToCart({ variants, product }: {
  variants: PdpVariant[];
  product: { name: string; slug: string; image: string };
}) {
  const cart = useCart();
  const colors = useMemo(
    () => Array.from(new Map(variants.map(v => [v.color, v.colorHex])).entries()),
    [variants]
  );
  const [color, setColor] = useState(colors[0]?.[0] ?? "");
  const [size, setSize] = useState<string>("");
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState("");

  const sizesForColor = variants.filter(v => v.color === color);
  const selected = variants.find(v => v.color === color && v.size === size);
  const price = selected?.price ?? sizesForColor[0]?.price ?? variants[0]?.price ?? 0;

  function add() {
    if (!selected) { setMessage("Please choose a size."); return; }
    if (selected.stock <= 0) { setMessage("This size is out of stock."); return; }
    cart.add(selected.id, {
      name: product.name, slug: product.slug, image: product.image,
      color: selected.color, size: selected.size,
      unitPrice: selected.price, regularPrice: selected.regularPrice, maxQty: selected.stock,
    }, qty);
    setMessage("");
  }

  const wished = selected ? cart.wishlist.includes(selected.id) : false;

  return (
    <div>
      <div className="flex items-baseline gap-3">
        <span className="font-display text-3xl">{inr(price)}</span>
        {selected && selected.regularPrice > selected.price && (
          <span className="text-ink/40 line-through">{inr(selected.regularPrice)}</span>
        )}
        <span className="text-xs text-clay">MRP incl. of all taxes</span>
      </div>

      {/* Colour */}
      <div className="mt-6">
        <p className="label">Colour — {color}</p>
        <div className="flex gap-2">
          {colors.map(([c, hex]) => (
            <button key={c} onClick={() => { setColor(c); setSize(""); }} title={c}
              aria-label={`Colour ${c}`} aria-pressed={color === c}
              className={`h-9 w-9 rounded-full border-2 ${color === c ? "border-copper" : "border-ink/20"}`}
              style={{ backgroundColor: hex }} />
          ))}
        </div>
      </div>

      {/* Size */}
      <div className="mt-5">
        <p className="label">Size {size && `— ${size}`}</p>
        <div className="flex flex-wrap gap-2">
          {sizesForColor.map(v => {
            const out = v.stock <= 0;
            const low = !out && v.stock <= 3;
            return (
              <button key={v.id} onClick={() => setSize(v.size)} disabled={out}
                aria-pressed={size === v.size}
                className={`relative min-w-12 border px-4 py-2.5 text-sm transition-colors
                  ${size === v.size ? "border-copper bg-copper text-ivory" : "border-ink/25 hover:border-copper"}
                  ${out ? "cursor-not-allowed opacity-35 line-through" : ""}`}>
                {v.size}
                {low && <span className="absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap bg-blood px-1 text-[9px] text-ivory">only {v.stock}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Quantity + CTA */}
      <div className="mt-6 flex flex-wrap items-stretch gap-3">
        <div className="flex items-center border border-ink/25">
          <button onClick={() => setQty(q => Math.max(1, q - 1))} className="px-4 py-3" aria-label="Decrease quantity">−</button>
          <span className="w-8 text-center text-sm" aria-live="polite">{qty}</span>
          <button onClick={() => setQty(q => Math.min(q + 1, selected?.stock ?? 10))} className="px-4 py-3" aria-label="Increase quantity">+</button>
        </div>
        <button onClick={add} className="btn-ink flex-1">Add to bag</button>
        <button
          onClick={() => selected ? cart.toggleWishlist(selected.id) : setMessage("Choose a size to wishlist this piece.")}
          className={`btn-ghost px-4 ${wished ? "border-copper text-copper" : ""}`}
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}>
          {wished ? "♥" : "♡"}
        </button>
      </div>
      {message && <p role="alert" className="mt-3 text-sm text-blood">{message}</p>}
    </div>
  );
}

export function PincodeCheck() {
  const [pin, setPin] = useState("");
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function check() {
    if (!pin) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/pincode?pin=${encodeURIComponent(pin)}`);
      setResult(await res.json());
    } catch {
      setResult({ ok: false, message: "Could not check right now. Please try again." });
    }
    setLoading(false);
  }

  return (
    <div className="mt-6 border border-ink/15 bg-white/50 p-4">
      <p className="label">Check delivery</p>
      <div className="flex gap-2">
        <input value={pin} onChange={e => setPin(e.target.value)} inputMode="numeric" maxLength={6}
          placeholder="Enter pincode" className="field" aria-label="Pincode" />
        <button onClick={check} disabled={loading} className="btn-ghost">{loading ? "…" : "Check"}</button>
      </div>
      {result && (
        <p role="status" className={`mt-2 text-sm ${result.ok ? "text-ink" : "text-blood"}`}>{result.message}</p>
      )}
    </div>
  );
}

export function ReviewForm({ productId, loggedIn }: { productId: string; loggedIn: boolean }) {
  const [state, action] = useFormState(submitReviewAction, {});
  const [rating, setRating] = useState(0);
  if (state.ok) return <p role="status" className="border border-copper/40 bg-sand p-4 text-sm">Thank you — your review will appear once approved.</p>;
  return (
    <form action={action} className="space-y-4 border border-ink/10 bg-white/50 p-6">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating} />
      <div>
        <p className="label">Your rating</p>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map(n => (
            <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} stars`}
              className={`text-2xl ${n <= rating ? "text-copper" : "text-ink/25"}`}>★</button>
          ))}
        </div>
      </div>
      {!loggedIn && <div><label className="label" htmlFor="rv-name">Your name</label><input id="rv-name" name="name" className="field" required /></div>}
      <div><label className="label" htmlFor="rv-title">Title</label><input id="rv-title" name="title" className="field" placeholder="Sums it up in a line" /></div>
      <div><label className="label" htmlFor="rv-body">Review</label><textarea id="rv-body" name="body" rows={4} className="field" required minLength={10} /></div>
      {state.error && <p role="alert" className="text-sm text-blood">{state.error}</p>}
      <FormButton className="btn-ink">Submit review</FormButton>
    </form>
  );
}
