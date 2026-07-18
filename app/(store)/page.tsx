import Link from "next/link";
import { db } from "@/lib/db";
import { getSetting } from "@/lib/shop";
import { HeroCarousel, ProductCard, type CardProduct } from "@/components/ProductCard";
import { Reveal } from "@/components/Reveal";
import { NewsletterBand } from "@/components/SiteChrome";

export const dynamic = "force-dynamic";

function toCard(p: any): CardProduct {
  const ratings = p.reviews.map((r: any) => r.rating);
  return {
    id: p.id, name: p.name, slug: p.slug, price: p.price, salePrice: p.salePrice,
    badge: p.badge, image: p.images[0]?.url ?? "", alt: p.images[0]?.alt ?? p.name,
    colors: Array.from(new Map(p.variants.map((v: any) => [v.color, { color: v.color, colorHex: v.colorHex }])).values()) as any,
    inStock: p.variants.some((v: any) => v.stock > 0),
    rating: ratings.length ? ratings.reduce((a: number, b: number) => a + b, 0) / ratings.length : null,
  };
}

const productInclude = {
  images: { where: { isPrimary: true }, take: 1 },
  variants: { where: { isActive: true }, select: { stock: true, color: true, colorHex: true } },
  reviews: { where: { isApproved: true }, select: { rating: true } },
} as const;

export default async function HomePage() {
  const [banners, newArrivals, bestSellers, categories, brandStory, reviews] = await Promise.all([
    db.banner.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    db.product.findMany({ where: { status: "PUBLISHED", isNewArrival: true, deletedAt: null }, take: 4, include: productInclude }),
    db.product.findMany({ where: { status: "PUBLISHED", isBestSeller: true, deletedAt: null }, take: 4, include: productInclude }),
    db.category.findMany({ where: { isActive: true, parentId: null }, orderBy: { sortOrder: "asc" }, take: 6 }),
    getSetting("brandStory"),
    db.review.findMany({ where: { isApproved: true, rating: { gte: 4 } }, take: 3, orderBy: { createdAt: "desc" }, include: { product: { select: { name: true } } } }),
  ]);

  return (
    <>
      <HeroCarousel slides={banners.map(b => ({ headline: b.headline, subline: b.subline, ctaLabel: b.ctaLabel, ctaHref: b.ctaHref, image: b.image }))} />

      {/* New arrivals */}
      <Section eyebrow="Just arrived" title="New arrivals" href="/shop?new=1">
        <Grid products={newArrivals.map(toCard)} />
      </Section>

      {/* Shop by category */}
      <section className="border-y border-ink/10 bg-ivory py-20 text-ink">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <Reveal>
            <p className="eyebrow">The wardrobe</p>
            <h2 className="display mt-2 text-4xl md:text-5xl">Shop by category</h2>
          </Reveal>
          <Reveal stagger className="mt-10 grid grid-cols-2 gap-px bg-ink/15 md:grid-cols-3">
            {categories.map(c => (
              <Link key={c.slug} href={`/shop?category=${c.slug}`}
                className="group bg-ivory p-8 transition-colors hover:bg-copper hover:text-black md:p-12">
                <p className="font-display text-2xl md:text-3xl">{c.name}</p>
                <p className="mt-2 line-clamp-2 text-sm text-ink/60 group-hover:text-black/80">{c.description}</p>
                <p className="mt-4 text-[11px] font-semibold uppercase tracking-widest2 text-copper group-hover:text-black">Explore →</p>
              </Link>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Best sellers */}
      <Section eyebrow="Most loved" title="Best sellers" href="/shop?best=1">
        <Grid products={bestSellers.map(toCard)} />
      </Section>

      {/* Brand story */}
      <section className="relative bg-sand">
        <div className="stitch" />
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-20 md:grid-cols-2 lg:px-8">
          <Reveal>
            <p className="eyebrow">Our story</p>
            <h2 className="display mt-3 text-4xl md:text-5xl">Woven from inheritance</h2>
            <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-ink/80">{brandStory}</p>
            <Link href="/about" className="btn-ink mt-8">Read the story</Link>
          </Reveal>
          <Reveal className="grid content-center gap-6">
            {[
              ["Fabric first", "Long-staple cottons, pure linens and handloom weaves, sourced from Indian mills we know by name."],
              ["Cut with intention", "Every block is drafted in-house and fit-tested across body types before a single metre is cut."],
              ["Finished by hand", "Bar-tacked stress points, corozo and horn buttons, and a final press before the garment leaves us."],
            ].map(([t, d]) => (
              <div key={t} className="border-l-2 border-copper pl-5">
                <p className="font-display text-xl">{t}</p>
                <p className="mt-1 text-sm text-clay">{d}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Reviews */}
      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
        <Reveal>
          <p className="eyebrow">In their words</p>
          <h2 className="display mt-2 text-4xl">What customers say</h2>
        </Reveal>
        <Reveal stagger className="mt-10 grid gap-6 md:grid-cols-3">
          {reviews.map(r => (
            <blockquote key={r.id} className="border border-ink/10 bg-white/50 p-7">
              <p className="text-copper" aria-label={`${r.rating} out of 5 stars`}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</p>
              <p className="mt-3 font-serifalt text-xl italic leading-snug">"{r.body}"</p>
              <footer className="mt-4 text-xs uppercase tracking-widest2 text-clay">{r.name} · {r.product.name}</footer>
            </blockquote>
          ))}
        </Reveal>
      </section>

      <NewsletterBand />
    </>
  );
}

function Section({ eyebrow, title, href, children }: { eyebrow: string; title: string; href: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
      <Reveal className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 className="display mt-2 text-4xl md:text-5xl">{title}</h2>
        </div>
        <Link href={href} className="hidden text-[12px] font-semibold uppercase tracking-widest2 text-copper hover:text-ink sm:block">
          View all →
        </Link>
      </Reveal>
      <div className="mt-10">{children}</div>
    </section>
  );
}

function Grid({ products }: { products: CardProduct[] }) {
  return (
    <Reveal stagger className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
      {products.map(p => <ProductCard key={p.id} p={p} />)}
    </Reveal>
  );
}
