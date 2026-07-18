"use client";

import { useState } from "react";
import { useFormState } from "react-dom";
import {
  adminLoginAction, adjustStockAction, saveBannerAction, saveCategoryAction,
  saveCouponAction, saveProductAction, saveSettingsAction, updateOrderAction,
  type ActionState,
} from "@/app/actions/admin";
import { FormButton } from "@/components/FormButton";

const init: ActionState = {};

export function AdminLoginForm() {
  const [state, action] = useFormState(adminLoginAction, init);
  return (
    <form action={action} className="space-y-4">
      <div><label className="label" htmlFor="ad-email">Email</label>
        <input id="ad-email" name="email" type="email" required className="field" autoComplete="email" /></div>
      <div><label className="label" htmlFor="ad-pass">Password</label>
        <input id="ad-pass" name="password" type="password" required className="field" autoComplete="current-password" /></div>
      {state.error && <p role="alert" className="text-sm text-blood">{state.error}</p>}
      <FormButton>Log in</FormButton>
    </form>
  );
}

// ── Product form ─────────────────────────────────────────────────

type VariantRow = { color: string; hex: string; size: string; stock: number; sku: string };
export type ProductFormData = {
  id?: string;
  values: Record<string, string | number | boolean | null | undefined>;
  variants: VariantRow[];
  categories: { id: string; name: string }[];
  sizeCharts: { id: string; name: string }[];
};

export function ProductForm({ data }: { data: ProductFormData }) {
  const [state, action] = useFormState(saveProductAction, init);
  const [variants, setVariants] = useState<VariantRow[]>(
    data.variants.length ? data.variants : [{ color: "Ink", hex: "#161210", size: "M", stock: 10, sku: "" }]
  );
  const v = data.values;

  const set = (i: number, patch: Partial<VariantRow>) =>
    setVariants(rows => rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <form action={action} className="space-y-8">
      {data.id && <input type="hidden" name="id" value={data.id} />}

      <section className="admin-card grid gap-4 md:grid-cols-2">
        <h2 className="font-display text-lg md:col-span-2">Basics</h2>
        <In n="name" l="Product name" d={v.name} required />
        <In n="slug" l="Slug (url)" d={v.slug} required placeholder="sindhu-oxford-shirt" />
        <In n="sku" l="Base SKU" d={v.sku} required />
        <div>
          <label className="label" htmlFor="pf-cat">Category</label>
          <select id="pf-cat" name="categoryId" defaultValue={String(v.categoryId ?? "")} required className="field">
            <option value="">Choose…</option>
            {data.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <In n="price" l="Price (₹)" d={v.price} type="number" step="1" required />
        <In n="salePrice" l="Sale price (₹, optional)" d={v.salePrice} type="number" step="1" />
        <In n="taxRate" l="GST %" d={v.taxRate ?? 5} type="number" step="0.5" />
        <In n="hsnCode" l="HSN code" d={v.hsnCode ?? "6205"} />
        <div className="md:col-span-2">
          <label className="label" htmlFor="pf-short">Short description</label>
          <input id="pf-short" name="shortDesc" defaultValue={String(v.shortDesc ?? "")} className="field" />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="pf-desc">Full description</label>
          <textarea id="pf-desc" name="description" rows={5} defaultValue={String(v.description ?? "")} className="field" />
        </div>
        <In n="imageUrl" l="Primary image URL" d={v.imageUrl} placeholder="/products/shirt-ivory.svg or a Cloudinary URL" />
        <div>
          <label className="label" htmlFor="pf-chart">Size chart</label>
          <select id="pf-chart" name="sizeChartId" defaultValue={String(v.sizeChartId ?? "")} className="field">
            <option value="">None</option>
            {data.sizeCharts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </section>

      <section className="admin-card grid gap-4 md:grid-cols-3">
        <h2 className="font-display text-lg md:col-span-3">Garment attributes</h2>
        <In n="fabric" l="Fabric" d={v.fabric} />
        <In n="composition" l="Composition" d={v.composition} />
        <In n="gsm" l="GSM" d={v.gsm} type="number" />
        <In n="fit" l="Fit" d={v.fit} />
        <In n="pattern" l="Pattern" d={v.pattern} />
        <In n="sleeve" l="Sleeve" d={v.sleeve} />
        <In n="collar" l="Collar" d={v.collar} />
        <In n="waistType" l="Waist type" d={v.waistType} />
        <In n="occasion" l="Occasion" d={v.occasion} />
        <In n="washCare" l="Wash care" d={v.washCare ?? "Machine wash cold"} />
      </section>

      <section className="admin-card">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg">Variants (colour × size)</h2>
          <button type="button" className="btn-ghost !px-4 !py-2"
            onClick={() => setVariants(r => [...r, { color: "", hex: "#161210", size: "", stock: 0, sku: "" }])}>
            + Add variant
          </button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px]">
            <thead><tr>
              <th className="admin-th">Colour</th><th className="admin-th">Hex</th><th className="admin-th">Size</th>
              <th className="admin-th">Stock</th><th className="admin-th">SKU</th><th className="admin-th" />
            </tr></thead>
            <tbody>
              {variants.map((row, i) => (
                <tr key={i}>
                  <td className="pr-2 py-1"><input aria-label="Colour" name="v_color" value={row.color} onChange={e => set(i, { color: e.target.value })} className="field !py-2" /></td>
                  <td className="pr-2 py-1"><input aria-label="Colour hex" name="v_hex" type="color" value={row.hex} onChange={e => set(i, { hex: e.target.value })} className="h-10 w-14 border border-ink/20" /></td>
                  <td className="pr-2 py-1"><input aria-label="Size" name="v_size" value={row.size} onChange={e => set(i, { size: e.target.value })} className="field !py-2 w-20" /></td>
                  <td className="pr-2 py-1"><input aria-label="Stock" name="v_stock" type="number" min={0} value={row.stock} onChange={e => set(i, { stock: parseInt(e.target.value || "0", 10) })} className="field !py-2 w-24" /></td>
                  <td className="pr-2 py-1"><input aria-label="SKU" name="v_sku" value={row.sku} onChange={e => set(i, { sku: e.target.value })} className="field !py-2" placeholder="BV-XXX-INK-M" /></td>
                  <td className="py-1"><button type="button" aria-label="Remove variant" onClick={() => setVariants(r => r.filter((_, j) => j !== i))} className="text-blood">✕</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-clay">New products start with this stock. For existing products, use Inventory for auditable stock adjustments.</p>
      </section>

      <section className="admin-card grid gap-4 md:grid-cols-3">
        <h2 className="font-display text-lg md:col-span-3">Merchandising & SEO</h2>
        <div>
          <label className="label" htmlFor="pf-status">Status</label>
          <select id="pf-status" name="status" defaultValue={String(v.status ?? "PUBLISHED")} className="field">
            {["DRAFT", "PUBLISHED", "ARCHIVED"].map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <In n="badge" l="Badge (e.g. New / Bestseller)" d={v.badge} />
        <In n="lowStockAt" l="Low-stock alert at" d={v.lowStockAt ?? 5} type="number" />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isNewArrival" defaultChecked={!!v.isNewArrival} /> New arrival</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isBestSeller" defaultChecked={!!v.isBestSeller} /> Best seller</label>
        <span />
        <In n="seoTitle" l="SEO title" d={v.seoTitle} />
        <div className="md:col-span-2">
          <label className="label" htmlFor="pf-seodesc">SEO description</label>
          <input id="pf-seodesc" name="seoDesc" defaultValue={String(v.seoDesc ?? "")} className="field" />
        </div>
      </section>

      {state.error && <p role="alert" className="border border-blood/40 bg-blood/10 p-3 text-sm text-blood">{state.error}</p>}
      <FormButton className="btn-ink">Save product</FormButton>
    </form>
  );
}

function In({ n, l, d, ...rest }: any) {
  return (
    <div>
      <label className="label" htmlFor={`pf-${n}`}>{l}</label>
      <input id={`pf-${n}`} name={n} defaultValue={d ?? ""} className="field" {...rest} />
    </div>
  );
}

// ── Inventory ────────────────────────────────────────────────────

export function StockAdjustForm({ variantId }: { variantId: string }) {
  const [state, action] = useFormState(adjustStockAction, init);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="variantId" value={variantId} />
      <input name="change" type="number" placeholder="±qty" className="field !w-24 !py-2" aria-label="Stock change" required />
      <select name="reason" className="field !w-36 !py-2" aria-label="Reason">
        {["RESTOCK", "ADJUSTMENT", "DAMAGE", "RETURN"].map(r => <option key={r}>{r}</option>)}
      </select>
      <input name="note" placeholder="Note" className="field !w-36 !py-2" aria-label="Note" />
      <FormButton className="btn-ghost !px-4 !py-2">Apply</FormButton>
      {state.error && <span role="alert" className="text-xs text-blood">{state.error}</span>}
      {state.ok && <span role="status" className="text-xs text-copper">Done</span>}
    </form>
  );
}

// ── Order update ─────────────────────────────────────────────────

const STATUSES = ["PLACED", "PAYMENT_CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "RETURN_REQUESTED", "RETURNED", "REFUND_INITIATED", "REFUND_COMPLETED"];

export function OrderUpdateForm({ order }: { order: { id: string; status: string; paymentStatus: string; courier: string; trackingNumber: string; trackingUrl: string; internalNote: string } }) {
  const [state, action] = useFormState(updateOrderAction, init);
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="orderId" value={order.id} />
      <div>
        <label className="label" htmlFor="ou-status">Status</label>
        <select id="ou-status" name="status" defaultValue={order.status} className="field">
          {STATUSES.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="ou-pay">Payment status</label>
        <select id="ou-pay" name="paymentStatus" defaultValue={order.paymentStatus} className="field">
          {["PENDING", "PAID", "FAILED", "REFUNDED"].map(s => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="ou-courier">Courier</label>
          <input id="ou-courier" name="courier" defaultValue={order.courier} className="field" placeholder="Delhivery / BlueDart…" /></div>
        <div><label className="label" htmlFor="ou-awb">AWB / tracking number</label>
          <input id="ou-awb" name="trackingNumber" defaultValue={order.trackingNumber} className="field" /></div>
      </div>
      <div><label className="label" htmlFor="ou-url">Tracking URL</label>
        <input id="ou-url" name="trackingUrl" defaultValue={order.trackingUrl} className="field" placeholder="https://…" /></div>
      <div><label className="label" htmlFor="ou-note">Internal note</label>
        <textarea id="ou-note" name="internalNote" rows={2} defaultValue={order.internalNote} className="field" /></div>
      {state.error && <p role="alert" className="text-sm text-blood">{state.error}</p>}
      {state.ok && <p role="status" className="text-sm text-copper">Order updated. Customer notified where applicable.</p>}
      <FormButton className="btn-ink">Update order</FormButton>
    </form>
  );
}

// ── Coupons ──────────────────────────────────────────────────────

export function CouponForm({ coupon }: { coupon?: any }) {
  const [state, action] = useFormState(saveCouponAction, init);
  return (
    <form action={action} className="admin-card grid gap-4 md:grid-cols-3">
      <h2 className="font-display text-lg md:col-span-3">{coupon ? `Edit ${coupon.code}` : "New coupon"}</h2>
      <In n="code" l="Code" d={coupon?.code} placeholder="FESTIVE20" required />
      <div>
        <label className="label" htmlFor="cf-kind">Type</label>
        <select id="cf-kind" name="kind" defaultValue={coupon?.kind ?? "PERCENT"} className="field">
          <option value="PERCENT">Percent off</option>
          <option value="FIXED">Fixed ₹ off</option>
          <option value="FREE_SHIPPING">Free shipping</option>
        </select>
      </div>
      <In n="value" l="Value (% or ₹)" d={coupon ? (coupon.kind === "PERCENT" ? coupon.value : coupon.value / 100) : ""} type="number" step="1" />
      <In n="minOrder" l="Min order (₹)" d={coupon ? coupon.minOrder / 100 : 0} type="number" />
      <In n="maxDiscount" l="Max discount (₹, optional)" d={coupon?.maxDiscount ? coupon.maxDiscount / 100 : ""} type="number" />
      <In n="usageLimit" l="Total usage limit (optional)" d={coupon?.usageLimit ?? ""} type="number" />
      <In n="startsAt" l="Starts (optional)" d={coupon?.startsAt ? String(coupon.startsAt).slice(0, 10) : ""} type="date" />
      <In n="endsAt" l="Ends (optional)" d={coupon?.endsAt ? String(coupon.endsAt).slice(0, 10) : ""} type="date" />
      <div className="flex items-end gap-5 pb-2">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="firstOrderOnly" defaultChecked={coupon?.firstOrderOnly} /> First order only</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={coupon ? coupon.isActive : true} /> Active</label>
      </div>
      {state.error && <p role="alert" className="text-sm text-blood md:col-span-3">{state.error}</p>}
      {state.ok && <p role="status" className="text-sm text-copper md:col-span-3">Coupon saved.</p>}
      <div><FormButton className="btn-ink">Save coupon</FormButton></div>
    </form>
  );
}

// ── Banners & settings ───────────────────────────────────────────

export function BannerForm({ banner }: { banner?: any }) {
  const [state, action] = useFormState(saveBannerAction, init);
  return (
    <form action={action} className="grid gap-3 border border-ink/10 bg-white p-4 md:grid-cols-2">
      {banner && <input type="hidden" name="id" value={banner.id} />}
      <In n="headline" l="Headline" d={banner?.headline} required />
      <In n="subline" l="Subline" d={banner?.subline} />
      <In n="ctaLabel" l="Button label" d={banner?.ctaLabel ?? "Shop now"} />
      <In n="ctaHref" l="Button link" d={banner?.ctaHref ?? "/shop"} />
      <In n="image" l="Image URL" d={banner?.image} />
      <In n="sortOrder" l="Sort order" d={banner?.sortOrder ?? 0} type="number" />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={banner ? banner.isActive : true} /> Active</label>
      {state.error && <p role="alert" className="text-sm text-blood md:col-span-2">{state.error}</p>}
      <div><FormButton className="btn-ghost !py-2.5">{banner ? "Update banner" : "Add banner"}</FormButton></div>
    </form>
  );
}

export function SettingsForm({ settings }: { settings: Record<string, string> }) {
  const [state, action] = useFormState(saveSettingsAction, init);
  const rupee = (k: string) => (parseInt(settings[k] ?? "0", 10) / 100).toString();
  return (
    <form action={action} className="admin-card grid gap-4 md:grid-cols-2">
      <h2 className="font-display text-lg md:col-span-2">Store settings</h2>
      <div className="md:col-span-2"><label className="label" htmlFor="st-ann">Announcement bar</label>
        <input id="st-ann" name="announcement" defaultValue={settings.announcement} className="field" /></div>
      <div className="md:col-span-2"><label className="label" htmlFor="st-story">Brand story (homepage)</label>
        <textarea id="st-story" name="brandStory" rows={3} defaultValue={settings.brandStory} className="field" /></div>
      <In n="whatsapp" l="WhatsApp number (with country code)" d={settings.whatsapp} />
      <In n="supportEmail" l="Support email" d={settings.supportEmail} />
      <In n="storeAddress" l="Store address" d={settings.storeAddress} />
      <span />
      <PaiseIn n="freeShippingAbove" l="Free shipping above (₹)" d={rupee("freeShippingAbove")} />
      <PaiseIn n="shippingFee" l="Shipping fee (₹)" d={rupee("shippingFee")} />
      <PaiseIn n="codMaxOrder" l="COD max order (₹)" d={rupee("codMaxOrder")} />
      {state.ok && <p role="status" className="text-sm text-copper md:col-span-2">Settings saved.</p>}
      {state.error && <p role="alert" className="text-sm text-blood md:col-span-2">{state.error}</p>}
      <div><FormButton className="btn-ink">Save settings</FormButton></div>
    </form>
  );
}

/** Rupee input that submits paise. */
function PaiseIn({ n, l, d }: { n: string; l: string; d: string }) {
  const [val, setVal] = useState(d);
  return (
    <div>
      <label className="label" htmlFor={`st-${n}`}>{l}</label>
      <input id={`st-${n}`} type="number" value={val} onChange={e => setVal(e.target.value)} className="field" />
      <input type="hidden" name={n} value={String(Math.round(parseFloat(val || "0") * 100))} />
    </div>
  );
}

// ── Categories ───────────────────────────────────────────────────

export function CategoryForm({ category }: { category?: any }) {
  const [state, action] = useFormState(saveCategoryAction, init);
  return (
    <form action={action} className="grid gap-3 border border-ink/10 bg-white p-4 md:grid-cols-4">
      {category && <input type="hidden" name="id" value={category.id} />}
      <In n="name" l="Name" d={category?.name} required />
      <In n="slug" l="Slug" d={category?.slug} required />
      <In n="sortOrder" l="Sort" d={category?.sortOrder ?? 0} type="number" />
      <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={category ? category.isActive : true} /> Active</label>
      <div className="md:col-span-3"><label className="label" htmlFor="cat-desc">Description</label>
        <input id="cat-desc" name="description" defaultValue={category?.description} className="field" /></div>
      {state.error && <p role="alert" className="text-sm text-blood md:col-span-4">{state.error}</p>}
      <div><FormButton className="btn-ghost !py-2.5">{category ? "Update" : "Add category"}</FormButton></div>
    </form>
  );
}
