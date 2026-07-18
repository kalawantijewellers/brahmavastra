"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/components/CartContext";
import { inr } from "@/lib/money";

type Hydrated = {
  id: string; color: string; size: string; stock: number; price: number; regularPrice: number;
  name: string; slug: string; image: string; available: boolean;
};

export default function WishlistPage() {
  const cart = useCart();
  const [items, setItems] = useState<Hydrated[] | null>(null);

  useEffect(() => {
    if (!cart.wishlist.length) { setItems([]); return; }
    fetch(`/api/variants?ids=${cart.wishlist.join(",")}`)
      .then(r => r.json())
      .then(d => setItems(d.variants))
      .catch(() => setItems([]));
  }, [cart.wishlist]);

  return (
    <div className="mx-auto max-w-5xl px-6 py-12 lg:px-8">
      <p className="eyebrow">Saved for later</p>
      <h1 className="display mt-2 text-4xl">Wishlist</h1>

      {items === null ? (
        <div className="mt-10 grid grid-cols-2 gap-5 md:grid-cols-3">
          {[...Array(3)].map((_, i) => <div key={i} className="skeleton aspect-[3/4]" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="py-24 text-center">
          <p className="font-serifalt text-2xl italic text-clay">Nothing saved yet.</p>
          <Link href="/shop" className="btn-ink mt-6">Discover the collection</Link>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3">
          {items.map(v => (
            <article key={v.id}>
              <Link href={`/product/${v.slug}`} className="block bg-sand">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={v.image} alt={v.name} className="aspect-[3/4] w-full object-cover" />
              </Link>
              <h2 className="mt-3 font-display text-[15px]">{v.name}</h2>
              <p className="text-xs text-clay">{v.color} · {v.size}</p>
              <p className="mt-1 text-sm font-semibold">{inr(v.price)}</p>
              <div className="mt-3 flex gap-2">
                <button
                  disabled={!v.available || v.stock <= 0}
                  onClick={() => cart.add(v.id, {
                    name: v.name, slug: v.slug, image: v.image, color: v.color, size: v.size,
                    unitPrice: v.price, regularPrice: v.regularPrice, maxQty: v.stock,
                  })}
                  className="btn-ink flex-1 !px-3 !py-2.5 disabled:opacity-40">
                  {v.available && v.stock > 0 ? "Add to bag" : "Out of stock"}
                </button>
                <button onClick={() => cart.toggleWishlist(v.id)} aria-label="Remove from wishlist" className="btn-ghost !px-3 !py-2.5">✕</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
