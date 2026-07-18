import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { effectivePrice } from "@/lib/money";
import { getCustomer } from "@/lib/auth";
import { AddToCart, PincodeCheck, ReviewForm } from "@/components/Pdp";
import { ProductCard, type CardProduct } from "@/components/ProductCard";
import { Reveal } from "@/components/Reveal";

export const dynamic = "force-dynamic";

async function getProduct(slug: string) {
  return db.product.findFirst({
    where: { slug, status: "PUBLISHED", deletedAt: null },
    include: {
      category: true,
      images: { orderBy: { sortOrder: "asc" } },
      variants: { where: { isActive: true } },
      faqs: true,
      reviews: { where: { isApproved: true }, orderBy: { createdAt: "desc" } },
      sizeChart: { include: { fields: { orderBy: { sortOrder: "asc" }, include: { values: true } } } },
    },
  });
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getProduct(params.slug);
  if (!p) return {};
  return {
    title: p.seoTitle || p.name,
    description: p.seoDesc || p.shortDesc,
    openGraph: { title: p.name, description: p.shortDesc, images: p.images[0]?.url ? [p.images[0].url] : [] },
  };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const [p, customer] = await Promise.all([getProduct(params.slug), getCustomer()]);
  if (!p) notFound();

  const related = await db.product.findMany({
    where: { categoryId: p.categoryId, id: { not: p.id }, status: "PUBLISHED", deletedAt: null },
    take: 4,
    include: {
      images: { where: { isPrimary: true }, take: 1 },
      variants: { where: { isActive: true }, select: { stock: true, color: true, colorHex: true } },
      reviews: { where: { isApproved: true }, select: { rating: true } },
    },
  });

  const avg = p.reviews.length ? p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length : null;
  const sizes = [...new Set(p.sizeChart?.fields.flatMap(f => f.values.map(v => v.size)) ?? [])];
  const inStock = p.variants.some(v => v.stock > 0);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.shortDesc,
    sku: p.sku,
    brand: { "@type": "Brand", name: "BrahmaVastra" },
    image: p.images.map(i => i.url),
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: (effectivePrice(p) / 100).toFixed(0),
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
    ...(avg ? { aggregateRating: { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: p.reviews.length } } : {}),
  };

  const specs: [string, string][] = ([
    ["Fabric", p.fabric], ["Composition", p.composition], ["GSM", p.gsm ? `${p.gsm}` : ""],
    ["Fit", p.fit], ["Pattern", p.pattern], ["Sleeve", p.sleeve], ["Collar", p.collar],
    ["Waist", p.waistType], ["Stretch", p.stretch], ["Transparency", p.transparency],
    ["Occasion", p.occasion], ["Wash care", p.washCare], ["Country of origin", p.origin], ["HSN", p.hsnCode],
  ] as [string, string][]).filter(([, v]) => v);

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav aria-label="Breadcrumb" className="text-xs text-clay">
        <Link href="/" className="hover:text-copper">Home</Link> /{" "}
        <Link href={`/shop?category=${p.category.slug}`} className="hover:text-copper">{p.category.name}</Link> /{" "}
        <span className="text-ink">{p.name}</span>
      </nav>

      <div className="mt-6 grid gap-12 lg:grid-cols-2">
        {/* Gallery */}
        <div className="grid grid-cols-2 gap-3">
          {p.images.map((img, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={img.id} src={img.url} alt={img.alt}
              className={`w-full bg-sand object-cover ${i === 0 ? "col-span-2 aspect-[4/5]" : "aspect-[3/4]"}`} />
          ))}
        </div>

        {/* Buy panel */}
        <div>
          {p.badge && <span className="eyebrow">{p.badge}</span>}
          <h1 className="display mt-1 text-4xl">{p.name}</h1>
          {avg && (
            <p className="mt-2 text-sm text-clay">
              <span className="text-copper">{"★".repeat(Math.round(avg))}</span> {avg.toFixed(1)} · {p.reviews.length} review{p.reviews.length !== 1 && "s"}
            </p>
          )}
          <p className="mt-3 font-serifalt text-lg italic text-clay">{p.shortDesc}</p>

          <div className="stitch my-6" />

          <AddToCart
            product={{ name: p.name, slug: p.slug, image: p.images[0]?.url ?? "" }}
            variants={p.variants.map(v => ({
              id: v.id, color: v.color, colorHex: v.colorHex, size: v.size,
              stock: v.stock - v.reserved,
              price: v.priceOverride ?? effectivePrice(p),
              regularPrice: p.price,
            }))}
          />

          <PincodeCheck />

          <ul className="mt-6 grid grid-cols-3 gap-3 text-center text-[11px] uppercase tracking-widest2 text-clay">
            <li className="border border-ink/10 p-3">Free shipping over ₹2,999</li>
            <li className="border border-ink/10 p-3">COD available</li>
            <li className="border border-ink/10 p-3">7-day easy exchange</li>
          </ul>
        </div>
      </div>

      {/* Description & specs */}
      <Reveal className="mt-16 grid gap-10 lg:grid-cols-2">
        <div>
          <h2 className="eyebrow">The garment</h2>
          <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-ink/85">{p.description}</p>
        </div>
        <div>
          <h2 className="eyebrow">Details</h2>
          <dl className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
            {specs.map(([k, v]) => (
              <div key={k} className="grid grid-cols-2 py-2.5 text-sm">
                <dt className="text-clay">{k}</dt><dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Reveal>

      {/* Size chart */}
      {p.sizeChart && (
        <Reveal className="mt-16">
          <h2 className="eyebrow">Size guide — {p.sizeChart.name}</h2>
          <p className="mt-1 text-sm text-clay">All measurements are garment measurements in centimetres.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] border border-ink/10 text-sm">
              <thead className="bg-sand">
                <tr>
                  <th className="admin-th">Measurement</th>
                  {sizes.map(s => <th key={s} className="admin-th text-center">{s}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10 bg-white/50">
                {p.sizeChart.fields.map(f => (
                  <tr key={f.id}>
                    <td className="admin-td font-medium">{f.name} ({f.unit})</td>
                    {sizes.map(s => (
                      <td key={s} className="admin-td text-center">{f.values.find(v => v.size === s)?.value ?? "—"}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
      )}

      {/* FAQs */}
      {p.faqs.length > 0 && (
        <Reveal className="mt-16 max-w-3xl">
          <h2 className="eyebrow">Questions, answered</h2>
          <div className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
            {p.faqs.map(f => (
              <details key={f.id} className="group py-4">
                <summary className="cursor-pointer list-none font-display text-lg">
                  {f.question} <span className="float-right text-copper group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-sm text-ink/75">{f.answer}</p>
              </details>
            ))}
          </div>
        </Reveal>
      )}

      {/* Reviews */}
      <Reveal className="mt-16">
        <h2 className="eyebrow">Reviews {avg && `· ${avg.toFixed(1)} ★`}</h2>
        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <div className="space-y-5">
            {p.reviews.length === 0 && <p className="font-serifalt text-lg italic text-clay">No reviews yet — be the first.</p>}
            {p.reviews.map(r => (
              <article key={r.id} className="border border-ink/10 bg-white/50 p-5">
                <p className="text-copper">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</p>
                {r.title && <p className="mt-1 font-display">{r.title}</p>}
                <p className="mt-1 text-sm text-ink/80">{r.body}</p>
                <p className="mt-2 text-xs uppercase tracking-widest2 text-clay">
                  {r.name} {r.isVerified && <span className="text-copper">· Verified buyer</span>}
                </p>
                {r.reply && <p className="mt-3 border-l-2 border-copper pl-3 text-sm text-clay">BrahmaVastra: {r.reply}</p>}
              </article>
            ))}
          </div>
          <ReviewForm productId={p.id} loggedIn={!!customer} />
        </div>
      </Reveal>

      {/* Related */}
      {related.length > 0 && (
        <Reveal className="mt-20">
          <h2 className="display text-3xl">Pairs well with</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {related.map(r => {
              const ratings = r.reviews.map(x => x.rating);
              const card: CardProduct = {
                id: r.id, name: r.name, slug: r.slug, price: r.price, salePrice: r.salePrice,
                badge: r.badge, image: r.images[0]?.url ?? "", alt: r.images[0]?.alt ?? r.name,
                colors: Array.from(new Map(r.variants.map(v => [v.color, { color: v.color, colorHex: v.colorHex }])).values()),
                inStock: r.variants.some(v => v.stock > 0),
                rating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null,
              };
              return <ProductCard key={r.id} p={card} />;
            })}
          </div>
        </Reveal>
      )}
    </div>
  );
}
