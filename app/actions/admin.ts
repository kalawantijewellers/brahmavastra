"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { audit, can, getAdmin, loginAdminSession, logout, rateLimit, verifyPassword } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { inr } from "@/lib/money";

export type ActionState = { error?: string; ok?: boolean };

async function requireAdmin(permission: string) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  if (!can(admin.role, permission)) throw new Error("You don't have permission for this action.");
  return admin;
}

// ── Auth ──────────────────────────────────────────────────────────

export async function adminLoginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").toLowerCase().trim();
  const password = String(formData.get("password") ?? "");
  if (!rateLimit(`admin:${email}`, 5)) return { error: "Too many attempts. Try again in 10 minutes." };
  const admin = await db.adminUser.findUnique({ where: { email } });
  if (!admin || !admin.isActive || !(await verifyPassword(password, admin.passwordHash)))
    return { error: "Incorrect email or password." };
  await loginAdminSession(admin.id);
  await audit(admin.id, "LOGIN", "AdminUser", admin.id);
  redirect("/admin");
}

export async function adminLogoutAction() {
  await logout("admin");
  redirect("/admin/login");
}

// ── Products ─────────────────────────────────────────────────────

const productSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/, "Slug may contain lowercase letters, numbers and hyphens"),
  sku: z.string().min(2),
  categoryId: z.string().min(1, "Choose a category"),
  price: z.coerce.number().positive("Enter a price"),
  salePrice: z.coerce.number().optional(),
  taxRate: z.coerce.number().min(0).max(28).default(5),
  hsnCode: z.string().default("6205"),
  shortDesc: z.string().default(""),
  description: z.string().default(""),
  fabric: z.string().default(""),
  composition: z.string().default(""),
  gsm: z.coerce.number().optional(),
  fit: z.string().default(""),
  pattern: z.string().default(""),
  sleeve: z.string().default(""),
  collar: z.string().default(""),
  waistType: z.string().default(""),
  occasion: z.string().default(""),
  washCare: z.string().default("Machine wash cold"),
  status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"]).default("PUBLISHED"),
  badge: z.string().default(""),
  lowStockAt: z.coerce.number().default(5),
  sizeChartId: z.string().optional(),
  seoTitle: z.string().default(""),
  seoDesc: z.string().default(""),
  imageUrl: z.string().default(""),
});

function parseVariants(formData: FormData) {
  // Variant rows arrive as parallel arrays
  const colors = formData.getAll("v_color").map(String);
  const hexes = formData.getAll("v_hex").map(String);
  const sizes = formData.getAll("v_size").map(String);
  const stocks = formData.getAll("v_stock").map(s => parseInt(String(s), 10) || 0);
  const skus = formData.getAll("v_sku").map(String);
  return colors
    .map((color, i) => ({ color, colorHex: hexes[i] || "#161210", size: sizes[i], stock: stocks[i], sku: skus[i] }))
    .filter(v => v.color && v.size && v.sku);
}

export async function saveProductAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin("products");
  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.errors[0].message };
  const d = parsed.data;
  const id = String(formData.get("id") || "");
  const variants = parseVariants(formData);
  if (!variants.length) return { error: "Add at least one variant (colour + size + SKU)." };

  const base = {
    name: d.name, slug: d.slug, sku: d.sku, categoryId: d.categoryId,
    price: Math.round(d.price * 100),
    salePrice: d.salePrice ? Math.round(d.salePrice * 100) : null,
    taxRate: d.taxRate, hsnCode: d.hsnCode,
    shortDesc: d.shortDesc, description: d.description,
    fabric: d.fabric, composition: d.composition, gsm: d.gsm ?? null,
    fit: d.fit, pattern: d.pattern, sleeve: d.sleeve, collar: d.collar,
    waistType: d.waistType, occasion: d.occasion, washCare: d.washCare,
    status: d.status, badge: d.badge, lowStockAt: d.lowStockAt,
    sizeChartId: d.sizeChartId || null,
    seoTitle: d.seoTitle, seoDesc: d.seoDesc,
    isNewArrival: formData.get("isNewArrival") === "on",
    isBestSeller: formData.get("isBestSeller") === "on",
  };

  try {
    if (id) {
      await db.product.update({ where: { id }, data: base });
      // Upsert variants; deactivate removed ones
      const existing = await db.variant.findMany({ where: { productId: id } });
      const keep = new Set<string>();
      for (const v of variants) {
        const match = existing.find(e => e.sku === v.sku || (e.color === v.color && e.size === v.size));
        if (match) {
          keep.add(match.id);
          await db.variant.update({ where: { id: match.id }, data: { ...v, isActive: true } });
        } else {
          await db.variant.create({ data: { ...v, productId: id } });
        }
      }
      await db.variant.updateMany({ where: { productId: id, id: { notIn: [...keep] } }, data: { isActive: false } });
      if (d.imageUrl) {
        await db.productImage.deleteMany({ where: { productId: id, isPrimary: true } });
        await db.productImage.create({ data: { productId: id, url: d.imageUrl, alt: d.name, isPrimary: true } });
      }
      await audit(admin.id, "UPDATE", "Product", id, d.name);
    } else {
      const created = await db.product.create({
        data: {
          ...base,
          images: d.imageUrl ? { create: { url: d.imageUrl, alt: d.name, isPrimary: true } } : undefined,
          variants: { create: variants },
        },
      });
      await audit(admin.id, "CREATE", "Product", created.id, d.name);
    }
  } catch (e: any) {
    if (String(e?.code) === "P2002") return { error: "A product with this slug or SKU already exists." };
    return { error: "Could not save the product. Check the fields and try again." };
  }
  revalidatePath("/admin/products");
  revalidatePath("/shop");
  redirect("/admin/products");
}

export async function duplicateProductAction(id: string) {
  const admin = await requireAdmin("products");
  const p = await db.product.findUnique({ where: { id }, include: { variants: true, images: true } });
  if (!p) return;
  const stamp = Date.now().toString(36);
  await db.product.create({
    data: {
      ...({ ...p, id: undefined, createdAt: undefined, updatedAt: undefined, deletedAt: undefined } as any),
      name: `${p.name} (copy)`,
      slug: `${p.slug}-copy-${stamp}`,
      sku: `${p.sku}-C${stamp}`,
      status: "DRAFT",
      variants: { create: p.variants.map(v => ({ sku: `${v.sku}-C${stamp}`, color: v.color, colorHex: v.colorHex, size: v.size, stock: 0 })) },
      images: { create: p.images.map(i => ({ url: i.url, alt: i.alt, kind: i.kind, sortOrder: i.sortOrder, isPrimary: i.isPrimary })) },
    },
  });
  await audit(admin.id, "DUPLICATE", "Product", id, p.name);
  revalidatePath("/admin/products");
}

export async function deleteProductAction(id: string) {
  const admin = await requireAdmin("products");
  await db.product.update({ where: { id }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
  await audit(admin.id, "DELETE", "Product", id);
  revalidatePath("/admin/products");
  revalidatePath("/shop");
}

// ── Inventory ────────────────────────────────────────────────────

export async function adjustStockAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin("inventory");
  const variantId = String(formData.get("variantId"));
  const change = parseInt(String(formData.get("change")), 10);
  const reason = String(formData.get("reason") || "ADJUSTMENT");
  const note = String(formData.get("note") || "");
  if (!variantId || !change) return { error: "Enter a non-zero adjustment." };

  const variant = await db.variant.findUnique({ where: { id: variantId }, include: { product: true } });
  if (!variant) return { error: "Variant not found." };
  if (variant.stock + change < 0) return { error: "Stock cannot go below zero." };

  await db.$transaction([
    db.variant.update({ where: { id: variantId }, data: { stock: { increment: change } } }),
    db.inventoryMovement.create({ data: { variantId, change, reason, note } }),
  ]);
  const after = variant.stock + change;
  if (after <= variant.product.lowStockAt) {
    await notify("low_stock_admin", "admin@brahmavastra.in", { sku: variant.sku, stock: String(after) });
  }
  await audit(admin.id, "STOCK_ADJUST", "Variant", variantId, `${change > 0 ? "+" : ""}${change} (${reason})`);
  revalidatePath("/admin/inventory");
  return { ok: true };
}

// ── Orders ───────────────────────────────────────────────────────

const ORDER_FLOW = ["PLACED", "PAYMENT_CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"];
const NOTIFY_MAP: Record<string, any> = {
  PAYMENT_CONFIRMED: "payment_confirmation", SHIPPED: "order_shipped",
  OUT_FOR_DELIVERY: "out_for_delivery", DELIVERED: "order_delivered",
  CANCELLED: "order_cancelled", REFUND_INITIATED: "refund_initiated", REFUND_COMPLETED: "refund_completed",
};

export async function updateOrderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin("orders");
  const orderId = String(formData.get("orderId"));
  const status = String(formData.get("status"));
  const paymentStatus = String(formData.get("paymentStatus") || "");
  const courier = String(formData.get("courier") || "");
  const trackingNumber = String(formData.get("trackingNumber") || "");
  const trackingUrl = String(formData.get("trackingUrl") || "");
  const internalNote = String(formData.get("internalNote") || "");

  const order = await db.order.findUnique({ where: { id: orderId }, include: { customer: true, items: true } });
  if (!order) return { error: "Order not found." };

  await db.$transaction(async tx => {
    // Restock on admin cancellation of an order that had reserved stock
    if (status === "CANCELLED" && order.status !== "CANCELLED") {
      for (const item of order.items) {
        await tx.variant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } });
        await tx.inventoryMovement.create({ data: { variantId: item.variantId, change: item.quantity, reason: "CANCEL", note: order.number } });
      }
    }
    // Restock on completed return
    if (status === "RETURNED" && order.status !== "RETURNED") {
      for (const item of order.items) {
        await tx.variant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } });
        await tx.inventoryMovement.create({ data: { variantId: item.variantId, change: item.quantity, reason: "RETURN", note: order.number } });
      }
    }
    await tx.order.update({
      where: { id: orderId },
      data: {
        status,
        ...(paymentStatus ? { paymentStatus } : {}),
        courier, trackingNumber, trackingUrl, internalNote,
      },
    });
    if (status !== order.status) {
      await tx.orderEvent.create({ data: { orderId, status, note: `Updated by ${admin.name}` } });
    }
  });

  const email = order.customer?.email ?? order.guestEmail;
  const template = NOTIFY_MAP[status];
  if (template && email && status !== order.status) {
    await notify(template, email, {
      name: order.shippingName, number: order.number, total: inr(order.total),
      courier, tracking: trackingNumber, amount: inr(order.total),
    });
  }
  await audit(admin.id, "ORDER_STATUS", "Order", orderId, `${order.status} → ${status}`);
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
  return { ok: true };
}

export async function updateReturnAction(id: string, status: string) {
  const admin = await requireAdmin("returns");
  const ret = await db.returnRequest.update({ where: { id }, data: { status }, include: { order: { include: { customer: true } } } });
  const email = ret.order.customer?.email ?? ret.order.guestEmail;
  if (email) {
    if (status === "APPROVED") await notify("return_approved", email, { number: ret.order.number });
    if (status === "REJECTED") await notify("return_rejected", email, { number: ret.order.number });
  }
  await audit(admin.id, "RETURN_STATUS", "ReturnRequest", id, status);
  revalidatePath("/admin/orders");
}

// ── Coupons ──────────────────────────────────────────────────────

export async function saveCouponAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin("coupons");
  const code = String(formData.get("code") ?? "").toUpperCase().trim();
  if (!/^[A-Z0-9]{3,20}$/.test(code)) return { error: "Code should be 3–20 letters/numbers." };
  const kind = String(formData.get("kind"));
  const value = Math.round(parseFloat(String(formData.get("value") || "0")) * (kind === "PERCENT" ? 1 : 100));
  const data = {
    code, kind, value,
    minOrder: Math.round(parseFloat(String(formData.get("minOrder") || "0")) * 100),
    maxDiscount: formData.get("maxDiscount") ? Math.round(parseFloat(String(formData.get("maxDiscount"))) * 100) : null,
    usageLimit: formData.get("usageLimit") ? parseInt(String(formData.get("usageLimit")), 10) : null,
    firstOrderOnly: formData.get("firstOrderOnly") === "on",
    startsAt: formData.get("startsAt") ? new Date(String(formData.get("startsAt"))) : null,
    endsAt: formData.get("endsAt") ? new Date(String(formData.get("endsAt"))) : null,
    isActive: formData.get("isActive") === "on",
  };
  await db.coupon.upsert({ where: { code }, update: data, create: data });
  await audit(admin.id, "SAVE", "Coupon", code);
  revalidatePath("/admin/coupons");
  return { ok: true };
}

export async function deleteCouponAction(id: string) {
  const admin = await requireAdmin("coupons");
  await db.coupon.update({ where: { id }, data: { isActive: false } });
  await audit(admin.id, "DISABLE", "Coupon", id);
  revalidatePath("/admin/coupons");
}

// ── Content: banners & settings ─────────────────────────────────

export async function saveBannerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin("content");
  const id = String(formData.get("id") || "");
  const data = {
    headline: String(formData.get("headline") ?? ""),
    subline: String(formData.get("subline") ?? ""),
    ctaLabel: String(formData.get("ctaLabel") ?? "Shop now"),
    ctaHref: String(formData.get("ctaHref") ?? "/shop"),
    image: String(formData.get("image") ?? ""),
    sortOrder: parseInt(String(formData.get("sortOrder") || "0"), 10),
    isActive: formData.get("isActive") === "on",
  };
  if (!data.headline) return { error: "Enter a headline." };
  if (id) await db.banner.update({ where: { id }, data });
  else await db.banner.create({ data });
  await audit(admin.id, "SAVE", "Banner", id);
  revalidatePath("/");
  revalidatePath("/admin/content");
  return { ok: true };
}

export async function deleteBannerAction(id: string) {
  await requireAdmin("content");
  await db.banner.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/admin/content");
}

export async function saveSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin("content");
  const keys = ["announcement", "whatsapp", "brandStory", "freeShippingAbove", "shippingFee", "codMaxOrder", "supportEmail", "storeAddress"];
  for (const key of keys) {
    const value = formData.get(key);
    if (value != null) await db.setting.upsert({ where: { key }, update: { value: String(value) }, create: { key, value: String(value) } });
  }
  await audit(admin.id, "SAVE", "Settings");
  revalidatePath("/");
  return { ok: true };
}

// ── Categories ───────────────────────────────────────────────────

export async function saveCategoryAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin("categories");
  const id = String(formData.get("id") || "");
  const data = {
    name: String(formData.get("name") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    description: String(formData.get("description") ?? ""),
    sortOrder: parseInt(String(formData.get("sortOrder") || "0"), 10),
    isActive: formData.get("isActive") === "on",
  };
  if (!data.name || !/^[a-z0-9-]+$/.test(data.slug)) return { error: "Enter a name and a lowercase slug." };
  try {
    if (id) await db.category.update({ where: { id }, data });
    else await db.category.create({ data });
  } catch {
    return { error: "A category with this slug already exists." };
  }
  await audit(admin.id, "SAVE", "Category", id || data.slug);
  revalidatePath("/admin/categories");
  revalidatePath("/");
  return { ok: true };
}

// ── Reviews ──────────────────────────────────────────────────────

export async function moderateReviewAction(id: string, approve: boolean) {
  const admin = await requireAdmin("reviews");
  await db.review.update({ where: { id }, data: { isApproved: approve } });
  await audit(admin.id, approve ? "APPROVE" : "REJECT", "Review", id);
  revalidatePath("/admin/reviews");
}
