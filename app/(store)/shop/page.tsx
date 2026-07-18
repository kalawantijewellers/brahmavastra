import Link from "next/link";
import { db } from "@/lib/db";
import { queryProducts, SORT_OPTIONS, type ShopFilters } from "@/lib/shop";
import { ProductCard, type CardProduct } from "@/components/ProductCard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Shop" };

type SP = Record<string, string | undefined>;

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

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const f: ShopFilters = {
    category: searchParams.category,
    collection: searchParams.collection,
    q: searchParams.q,
    size: searchParams.size,
    color: searchParams.color,
    fabric: searchParams.fabric,
    fit: searchParams.fit,
    occasion: searchParams.occasion,
    minPrice: searchParams.min ? parseInt(searchParams.min, 10) : undefined,
    maxPrice: searchParams.max ? parseInt(searchParams.max, 10) : undefined,
    discounted: searchParams.discounted === "1",
    inStock: searchParams.instock === "1",
    newArrivals: searchParams.new === "1",
    bestSellers: searchParams.best === "1",
    sort: searchParams.sort,
    page: searchParams.page ? parseInt(searchParams.page, 10) : 1,
  };

  const [{ products, total, page, pages }, categories, facets] = await Promise.all([
    queryProducts(f),
    db.category.findMany({ where: { isActive: true, parentId: null }, orderBy: { sortOrder: "asc" } }),
    db.product.findMany({
      where: { status: "PUBLISHED", deletedAt: null },
      select: { fabric: true, fit: true, variants: { where: { isActive: true }, select: { color: true, size: true } } },
    }),
  ]);

  const allColors = [...new Set(facets.flatMap(p => p.variants.map(v => v.color)))].sort();
  const allSizes = [...new Set(facets.flatMap(p => p.variants.map(v => v.size)))];
  const allFits = [...new Set(facets.map(p => p.fit).filter(Boolean))].sort();
  const activeCat = categories.find(c => c.slug === f.category);

  const heading = f.q ? `Search: "${f.q}"`
    : f.newArrivals ? "New arrivals"
    : f.bestSellers ? "Best sellers"
    : f.discounted ? "Offers"
    : activeCat?.name ?? "All clothing";

  // Build a URL preserving other params
  const link = (patch: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    const merged: Record<string, string | undefined> = { ...searchParams, page: undefined, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, v);
    const s = params.toString();
    return `/shop${s ? `?${s}` : ""}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
      <header>
        <p className="eyebrow">The wardrobe</p>
        <h1 className="display mt-2 text-4xl md:text-5xl">{heading}</h1>
        {activeCat?.description && <p className="mt-2 max-w-xl font-serifalt text-lg italic text-clay">{activeCat.description}</p>}
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[240px_1fr]">
        {/* Filters */}
        <aside aria-label="Filters" className="space-y-8">
          <FilterGroup title="Category">
            <FilterLink href={link({ category: undefined })} active={!f.category}>All</FilterLink>
            {categories.map(c => (
              <FilterLink key={c.slug} href={link({ category: c.slug })} active={f.category === c.slug}>{c.name}</FilterLink>
            ))}
          </FilterGroup>

          <FilterGroup title="Size">
            <div className="flex flex-wrap gap-2">
              {allSizes.map(s => (
                <Link key={s} href={link({ size: f.size === s ? undefined : s })}
                  className={`border px-3 py-1.5 text-xs ${f.size === s ? "border-copper bg-copper text-ivory" : "border-ink/20 hover:border-copper"}`}>
                  {s}
                </Link>
              ))}
            </div>
          </FilterGroup>

          <FilterGroup title="Colour">
            {allColors.map(c => (
              <FilterLink key={c} href={link({ color: f.color === c ? undefined : c })} active={f.color === c}>{c}</FilterLink>
            ))}
          </FilterGroup>

          {allFits.length > 0 && (
            <FilterGroup title="Fit">
              {allFits.map(x => (
                <FilterLink key={x} href={link({ fit: f.fit === x ? undefined : x })} active={f.fit === x}>{x}</FilterLink>
              ))}
            </FilterGroup>
          )}

          <FilterGroup title="Price">
            {[["Under ₹2,000", "0", "2000"], ["₹2,000 – ₹3,500", "2000", "3500"], ["₹3,500 – ₹5,000", "3500", "5000"], ["Above ₹5,000", "5000", ""]].map(([label, min, max]) => {
              const active = searchParams.min === min && (searchParams.max ?? "") === max;
              return (
                <FilterLink key={label} active={active}
                  href={link(active ? { min: undefined, max: undefined } : { min, max: max || undefined })}>
                  {label}
                </FilterLink>
              );
            })}
          </FilterGroup>

          <FilterGroup title="More">
            <FilterLink href={link({ discounted: f.discounted ? undefined : "1" })} active={!!f.discounted}>On sale</FilterLink>
            <FilterLink href={link({ instock: f.inStock ? undefined : "1" })} active={!!f.inStock}>In stock only</FilterLink>
            <FilterLink href={link({ new: f.newArrivals ? undefined : "1" })} active={!!f.newArrivals}>New arrivals</FilterLink>
          </FilterGroup>

          <Link href="/shop" className="inline-block text-xs uppercase tracking-widest2 text-copper underline">Clear all filters</Link>
        </aside>

        {/* Results */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 pb-4">
            <p className="text-sm text-clay">{total} {total === 1 ? "piece" : "pieces"}</p>
            <nav aria-label="Sort" className="flex flex-wrap gap-3">
              {SORT_OPTIONS.map(o => (
                <Link key={o.value} href={link({ sort: o.value })}
                  className={`text-xs uppercase tracking-widest2 ${(f.sort ?? "featured") === o.value ? "text-copper" : "text-ink/60 hover:text-ink"}`}>
                  {o.label}
                </Link>
              ))}
            </nav>
          </div>

          {products.length === 0 ? (
            <div className="py-24 text-center">
              <p className="font-serifalt text-2xl italic text-clay">Nothing matches these filters yet.</p>
              <Link href="/shop" className="btn-ghost mt-6">View everything</Link>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 xl:grid-cols-3">
              {products.map(p => <ProductCard key={p.id} p={toCard(p)} />)}
            </div>
          )}

          {pages > 1 && (
            <nav aria-label="Pagination" className="mt-12 flex justify-center gap-2">
              {Array.from({ length: pages }, (_, i) => i + 1).map(n => (
                <Link key={n} href={link({ page: String(n) })}
                  className={`flex h-9 w-9 items-center justify-center border text-sm ${n === page ? "border-copper bg-copper text-ivory" : "border-ink/20 hover:border-copper"}`}
                  aria-current={n === page ? "page" : undefined}>
                  {n}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="eyebrow mb-3">{title}</p>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function FilterLink({ href, active, children }: { href: string; active?: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} className={`block text-sm ${active ? "font-semibold text-copper" : "text-ink/70 hover:text-ink"}`}>
      {active ? "— " : ""}{children}
    </Link>
  );
}
