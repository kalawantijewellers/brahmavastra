"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "./CartContext";
import { inr } from "@/lib/money";

type Cat = { name: string; slug: string };

export function Header({ categories, announcement, loggedIn }: { categories: Cat[]; announcement: string; loggedIn: boolean }) {
  const cart = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <>
      {announcement && (
        <div className="border-b border-ink/10 bg-ivory px-4 py-2 text-center text-[11px] font-medium uppercase tracking-widest2 text-clay">
          {announcement}
        </div>
      )}
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-ivory/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 lg:px-8">
          <button className="lg:hidden" onClick={() => setMenuOpen(v => !v)} aria-label="Open menu" aria-expanded={menuOpen}>
            <span className="block h-px w-6 bg-ink" /><span className="mt-1.5 block h-px w-6 bg-ink" /><span className="mt-1.5 block h-px w-4 bg-ink" />
          </button>

          <Link href="/" className="font-display text-xl tracking-[0.18em] lg:text-2xl">
            BRAHMA<span className="text-copper">VASTRA</span>
          </Link>

          <nav className="hidden items-center gap-8 lg:flex" aria-label="Main">
            <div className="relative" onMouseEnter={() => setShopOpen(true)} onMouseLeave={() => setShopOpen(false)}>
              <Link href="/shop" className="text-[12px] font-semibold uppercase tracking-widest2 hover:text-copper" aria-expanded={shopOpen}>
                Shop
              </Link>
              {shopOpen && (
                <div className="absolute left-1/2 top-full w-[560px] -translate-x-1/2 border border-ink/10 bg-ivory p-8 shadow-xl">
                  <p className="eyebrow mb-4">Categories</p>
                  <div className="grid grid-cols-2 gap-x-8 gap-y-3">
                    {categories.map(c => (
                      <Link key={c.slug} href={`/shop?category=${c.slug}`} className="font-display text-lg hover:text-copper">
                        {c.name}
                      </Link>
                    ))}
                  </div>
                  <div className="stitch my-5" />
                  <div className="flex gap-6 text-[12px] font-semibold uppercase tracking-widest2">
                    <Link href="/shop?new=1" className="hover:text-copper">New arrivals</Link>
                    <Link href="/shop?best=1" className="hover:text-copper">Best sellers</Link>
                    <Link href="/shop?discounted=1" className="hover:text-copper">Offers</Link>
                  </div>
                </div>
              )}
            </div>
            <Link href="/shop?collection=monsoon-26" className="text-[12px] font-semibold uppercase tracking-widest2 hover:text-copper">Collections</Link>
            <Link href="/about" className="text-[12px] font-semibold uppercase tracking-widest2 hover:text-copper">Our story</Link>
            <Link href="/size-guide" className="text-[12px] font-semibold uppercase tracking-widest2 hover:text-copper">Size guide</Link>
          </nav>

          <div className="flex items-center gap-4">
            <button onClick={() => setSearchOpen(v => !v)} aria-label="Search" className="hover:text-copper">
              <SearchIcon />
            </button>
            <Link href={loggedIn ? "/account" : "/login"} aria-label="Account" className="hidden hover:text-copper sm:block">
              <UserIcon />
            </Link>
            <Link href="/wishlist" aria-label="Wishlist" className="relative hover:text-copper">
              <HeartIcon />
              {cart.wishlist.length > 0 && <Badge n={cart.wishlist.length} />}
            </Link>
            <button onClick={() => cart.setDrawerOpen(true)} aria-label={`Cart, ${cart.count} items`} className="relative hover:text-copper">
              <BagIcon />
              {cart.count > 0 && <Badge n={cart.count} />}
            </button>
          </div>
        </div>

        {searchOpen && (
          <form action="/shop" className="border-t border-ink/10 bg-ivory px-4 py-3">
            <div className="mx-auto flex max-w-3xl gap-2">
              <input name="q" autoFocus placeholder="Search shirts, linen, trousers…" className="field" aria-label="Search products" />
              <button className="btn-ink">Search</button>
            </div>
          </form>
        )}

        {menuOpen && (
          <nav className="border-t border-ink/10 bg-ivory px-6 py-6 lg:hidden" aria-label="Mobile">
            <div className="grid gap-4">
              {categories.map(c => (
                <Link key={c.slug} href={`/shop?category=${c.slug}`} onClick={() => setMenuOpen(false)} className="font-display text-xl">
                  {c.name}
                </Link>
              ))}
              <div className="stitch my-2" />
              <Link href="/shop?new=1" onClick={() => setMenuOpen(false)} className="text-sm uppercase tracking-widest2">New arrivals</Link>
              <Link href="/about" onClick={() => setMenuOpen(false)} className="text-sm uppercase tracking-widest2">Our story</Link>
              <Link href={loggedIn ? "/account" : "/login"} onClick={() => setMenuOpen(false)} className="text-sm uppercase tracking-widest2">Account</Link>
            </div>
          </nav>
        )}
      </header>

      <CartDrawer />
    </>
  );
}

function Badge({ n }: { n: number }) {
  return (
    <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-copper px-1 text-[10px] font-bold text-ivory">
      {n}
    </span>
  );
}

function CartDrawer() {
  const cart = useCart();
  if (!cart.drawerOpen) return null;
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-label="Shopping cart">
      <button className="absolute inset-0 bg-black/70" onClick={() => cart.setDrawerOpen(false)} aria-label="Close cart" />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-ivory shadow-2xl">
        <div className="flex items-center justify-between border-b border-ink/10 px-6 py-5">
          <h2 className="font-display text-lg tracking-widest2">YOUR BAG ({cart.count})</h2>
          <button onClick={() => cart.setDrawerOpen(false)} className="text-2xl leading-none" aria-label="Close">×</button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-serifalt text-2xl italic text-clay">Your bag is empty.</p>
              <Link href="/shop" onClick={() => cart.setDrawerOpen(false)} className="btn-ghost mt-6">Start shopping</Link>
            </div>
          ) : (
            cart.items.map(item => (
              <div key={item.variantId} className="flex gap-4 border-b border-ink/10 py-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.meta.image} alt={item.meta.name} className="h-24 w-20 bg-sand object-cover" />
                <div className="flex-1">
                  <p className="font-display">{item.meta.name}</p>
                  <p className="text-xs text-clay">{item.meta.color} · {item.meta.size}</p>
                  <div className="mt-2 flex items-center gap-3">
                    <button onClick={() => cart.setQty(item.variantId, item.quantity - 1)} className="h-7 w-7 border border-ink/20" aria-label="Decrease quantity">−</button>
                    <span className="text-sm" aria-live="polite">{item.quantity}</span>
                    <button onClick={() => cart.setQty(item.variantId, item.quantity + 1)} className="h-7 w-7 border border-ink/20" aria-label="Increase quantity">+</button>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{inr(item.meta.unitPrice * item.quantity)}</p>
                  <button onClick={() => cart.remove(item.variantId)} className="mt-2 text-xs text-clay underline">Remove</button>
                </div>
              </div>
            ))
          )}
        </div>
        {cart.items.length > 0 && (
          <div className="border-t border-ink/10 px-6 py-5">
            <div className="mb-4 flex justify-between font-semibold">
              <span>Subtotal</span><span>{inr(cart.subtotal)}</span>
            </div>
            <div className="grid gap-2">
              <Link href="/checkout" onClick={() => cart.setDrawerOpen(false)} className="btn-ink w-full">Proceed to checkout</Link>
              <Link href="/cart" onClick={() => cart.setDrawerOpen(false)} className="btn-ghost w-full">View bag</Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

const ic = "h-5 w-5";
function SearchIcon() { return <svg className={ic} fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>; }
function UserIcon() { return <svg className={ic} fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6" /></svg>; }
function HeartIcon() { return <svg className={ic} fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path d="M12 21C7 16.5 3 13 3 8.8 3 6 5.2 4 7.8 4c1.7 0 3.2.9 4.2 2.4C13 4.9 14.5 4 16.2 4 18.8 4 21 6 21 8.8c0 4.2-4 7.7-9 12.2Z" /></svg>; }
function BagIcon() { return <svg className={ic} fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path d="M6 8h12l-1 13H7L6 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>; }
