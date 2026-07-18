"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Price } from "./Price";

export type CardProduct = {
  id: string; name: string; slug: string; price: number; salePrice: number | null;
  badge: string; image: string; alt: string;
  colors: { color: string; colorHex: string }[];
  inStock: boolean;
  rating: number | null;
};

export function ProductCard({ p }: { p: CardProduct }) {
  const onSale = p.salePrice != null && p.salePrice < p.price;
  return (
    <article className="group relative">
      <Link href={`/product/${p.slug}`} className="block overflow-hidden bg-sand">
        <div className="relative aspect-square">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={p.image} alt={p.alt} loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
          />
          {(onSale || p.badge) && (
            <span className="absolute left-3 top-3 rounded-full border border-ink/80 bg-ivory/70 px-3 py-1 text-[11px] uppercase tracking-widest2 text-ink backdrop-blur-sm">
              {onSale ? "Sale" : p.badge}
            </span>
          )}
          {!p.inStock && (
            <span className="absolute inset-x-0 bottom-0 bg-ivory/85 py-2 text-center text-[11px] font-semibold uppercase tracking-widest2 text-ink">
              Sold out
            </span>
          )}
        </div>
      </Link>
      <div className="mt-3 flex items-start justify-between gap-2">
        <div>
          <Link href={`/product/${p.slug}`}>
            <h3 className="font-display text-[14px] leading-snug hover:text-copper">{p.name}</h3>
          </Link>
          <div className="mt-1"><Price price={p.price} salePrice={p.salePrice} size="sm" /></div>
          <div className="mt-2 flex items-center gap-1.5">
            {p.colors.slice(0, 4).map(c => (
              <span key={c.color} title={c.color} className="h-3 w-3 rounded-full border border-ink/30" style={{ backgroundColor: c.colorHex }} />
            ))}
            {p.rating != null && <span className="ml-1 text-[11px] text-clay">★ {p.rating.toFixed(1)}</span>}
          </div>
        </div>
      </div>
    </article>
  );
}

type Slide = { headline: string; subline: string; ctaLabel: string; ctaHref: string; image: string };

export function HeroCarousel({ slides }: { slides: Slide[] }) {
  return <HeroInner slides={slides} />;
}

function HeroMedia({ src, active }: { src: string; active: boolean }) {
  const cls = `absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${active ? "opacity-60" : "opacity-0"}`;
  if (src.endsWith(".mp4") || src.endsWith(".webm")) {
    return (
      <video className={cls} autoPlay muted loop playsInline aria-hidden>
        <source src={src} type={src.endsWith(".webm") ? "video/webm" : "video/mp4"} />
      </video>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" aria-hidden className={cls} />;
}

function HeroInner({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (slides.length < 2) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const t = setInterval(() => setI(v => (v + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, [slides.length]);

  if (!slides.length) return null;
  const s = slides[i];
  return (
    <section className="grain relative flex min-h-[92vh] items-center justify-center overflow-hidden bg-ivory text-center text-ink">
      {slides.map((slide, j) => <HeroMedia key={j} src={slide.image} active={j === i} />)}
      <div className="absolute inset-0 bg-gradient-to-t from-ivory via-transparent to-ivory/60" />

      <div className="relative z-10 mx-auto w-full max-w-4xl px-6 pb-24 pt-32">
        <p className="text-[11px] uppercase tracking-widest2 text-clay">BrahmaVastra · Est. Maharashtra</p>
        <h1 key={s.headline} className="display mt-6 text-4xl md:text-6xl">{s.headline}</h1>
        <p className="mx-auto mt-6 inline-block border border-ink/30 bg-ivory/50 px-5 py-2.5 text-sm text-ink/85 backdrop-blur-sm">
          {s.subline}
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href={s.ctaHref} className="btn-ink">{s.ctaLabel}</Link>
          <Link href="/about" className="btn-ghost">Our story</Link>
        </div>
        {slides.length > 1 && (
          <div className="mt-12 flex justify-center gap-2">
            {slides.map((_, j) => (
              <button key={j} onClick={() => setI(j)} aria-label={`Slide ${j + 1}`}
                className={`h-1 w-10 rounded-full transition-colors ${j === i ? "bg-copper" : "bg-ink/25"}`} />
            ))}
          </div>
        )}
      </div>

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-[11px] uppercase tracking-widest2 text-clay">
        Scroll ↓
      </div>
    </section>
  );
}
