"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { getCustomer } from "@/lib/auth";
import { shippingFor, getSetting } from "@/lib/shop";
import { notify } from "@/lib/notify";
import { effectivePrice, inr } from "@/lib/money";

export type CartLine = { variantId: string; quantity: number };

/** Price the cart entirely server-side — never trust client prices. */
export async function priceCart(lines: CartLine[], couponCode?: string, customerEmail?: string) {
  const variants = await db.variant.findMany({
    where: { id: { in: lines.map(l => l.variantId) } },
    include: { product: { include: { images: { where: { isPrimary: true }, take: 1 } } } },
  });

  const items = lines.flatMap(l => {
    const v = variants.find(x => x.id === l.variantId);
    if (!v || !v.isActive || v.product.status !== "PUBLISHED") return [];
    const unitPrice = v.priceOverride ?? effectivePrice(v.product);
    return [{
      variantId: v.id,
      productId: v.product.id,
      name: v.product.name,
      slug: v.product.slug,
      image: v.product.images[0]?.url ?? "",
      color: v.color,
      size: v.size,
      sku: v.sku,
      unitPrice,
      regularPrice: v.product.price,
      taxRate: v.product.taxRate,
      available: v.stock - v.reserved,
      quantity: Math.min(l.quantity, Math.max(0, v.stock - v.reserved)),
      requested: l.quantity,
    }];
  }).filter(i => i.quantity > 0);

  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const savings = items.reduce((s, i) => s + (i.regularPrice - i.unitPrice) * i.quantity, 0);

  // Coupon
  let discount = 0;
  let couponId: string | null = null;
  let couponError: string | null = null;
  let freeShipCoupon = false;
  if (couponCode) {
    const c = await db.coupon.findUnique({ where: { code: couponCode.toUpperCase().trim() } });
    const now = new Date();
    if (!c || !c.isActive) couponError = "This coupon code is not valid.";
    else if (c.startsAt && c.startsAt > now) couponError = "This coupon is not active yet.";
    else if (c.endsAt && c.endsAt < now) couponError = "This coupon has expired.";
    else if (c.usageLimit != null && c.usedCount >= c.usageLimit) couponError = "This coupon has been fully redeemed.";
    else if (subtotal < c.minOrder) couponError = `Add ${inr(c.minOrder - subtotal)} more to use this coupon.`;
    else {
      if (c.firstOrderOnly && customerEmail) {
        const prior = await db.order.count({
          where: { OR: [{ guestEmail: customerEmail }, { customer: { email: customerEmail } }], status: { not: "CANCELLED" } },
        });
        if (prior > 0) couponError = "This coupon is for first orders only.";
      }
      if (!couponError) {
        couponId = c.id;
        if (c.kind === "PERCENT") discount = Math.min(Math.round((subtotal * c.value) / 100), c.maxDiscount ?? Infinity);
        else if (c.kind === "FIXED") discount = Math.min(c.value, subtotal);
        else if (c.kind === "FREE_SHIPPING") freeShipCoupon = true;
      }
    }
  }

  // Included GST breakdown (prices are inclusive)
  const tax = items.reduce((s, i) => {
    const line = i.unitPrice * i.quantity;
    return s + Math.round(line - line / (1 + i.taxRate / 100));
  }, 0);

  const shippingFee = freeShipCoupon ? 0 : await shippingFor(subtotal - discount);
  const total = subtotal - discount + shippingFee;

  return { items, subtotal, savings, discount, couponId, couponError, shippingFee, tax, total };
}

const checkoutSchema = z.object({
  email: z.string().email("Enter a valid email"),
  name: z.string().min(2, "Enter the recipient's name"),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  line1: z.string().min(3, "Enter the street address"),
  line2: z.string().optional().default(""),
  city: z.string().min(2, "Enter the city"),
  state: z.string().min(2, "Enter the state"),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit pincode"),
  paymentMethod: z.enum(["COD", "RAZORPAY", "STRIPE"]),
  orderNote: z.string().optional().default(""),
  giftMessage: z.string().optional().default(""),
  terms: z.literal("on", { errorMap: () => ({ message: "Please accept the terms to continue." }) }),
});

export type PlaceOrderResult = { error?: string; orderId?: string };

export async function placeOrderAction(
  lines: CartLine[],
  couponCode: string,
  formData: FormData
): Promise<PlaceOrderResult> {
  if (!lines.length) return { error: "Your cart is empty." };
  const parsed = checkoutSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.errors[0].message };
  const d = parsed.data;

  const customer = await getCustomer();
  const priced = await priceCart(lines, couponCode || undefined, customer?.email ?? d.email);
  if (priced.couponError && couponCode) return { error: priced.couponError };
  if (!priced.items.length) return { error: "None of the items in your cart are available any more." };
  const short = priced.items.find(i => i.quantity < i.requested);
  if (short) return { error: `Only ${i0(short.quantity)} of "${short.name}" (${short.size}) left in stock. Please update your cart.` };

  if (d.paymentMethod === "COD") {
    const codMax = parseInt(await getSetting("codMaxOrder", "1500000"), 10);
    if (priced.total > codMax) return { error: `Cash on delivery is available for orders up to ${inr(codMax)}. Please pay online.` };
  }

  // Transaction: re-check stock, decrement, create order + events + movements
  try {
    const order = await db.$transaction(async tx => {
      for (const item of priced.items) {
        const updated = await tx.variant.updateMany({
          where: { id: item.variantId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count === 0) throw new Error(`"${item.name}" (${item.size}) just went out of stock.`);
        await tx.inventoryMovement.create({
          data: { variantId: item.variantId, change: -item.quantity, reason: "ORDER" },
        });
      }
      const count = await tx.order.count();
      const number = `BV-${new Date().getFullYear()}-${String(count + 1).padStart(6, "0")}`;
      const created = await tx.order.create({
        data: {
          number,
          customerId: customer?.id ?? null,
          guestEmail: customer ? "" : d.email,
          guestName: customer ? "" : d.name,
          guestPhone: customer ? "" : d.phone,
          paymentMethod: d.paymentMethod,
          paymentStatus: d.paymentMethod === "COD" ? "PENDING" : "PENDING",
          subtotal: priced.subtotal,
          discount: priced.discount,
          couponId: priced.couponId,
          shippingFee: priced.shippingFee,
          tax: priced.tax,
          total: priced.total,
          shippingName: d.name,
          shippingPhone: d.phone,
          shippingLine1: d.line1,
          shippingLine2: d.line2,
          shippingCity: d.city,
          shippingState: d.state,
          shippingPin: d.pincode,
          orderNote: d.orderNote,
          giftMessage: d.giftMessage,
          items: {
            create: priced.items.map(i => ({
              variantId: i.variantId,
              productName: i.name,
              color: i.color,
              size: i.size,
              sku: i.sku,
              unitPrice: i.unitPrice,
              quantity: i.quantity,
            })),
          },
          events: { create: { status: "PLACED", note: "Order placed by customer" } },
        },
      });
      if (priced.couponId) {
        await tx.coupon.update({ where: { id: priced.couponId }, data: { usedCount: { increment: 1 } } });
      }
      return created;
    });

    // NOTE: For RAZORPAY/STRIPE, this is where you create the gateway order and
    // redirect to payment. See README → "Payment gateway setup". In dev, online
    // payments are recorded as PENDING and can be marked PAID from the admin panel.
    await notify("order_confirmation", customer?.email ?? d.email, {
      name: d.name, number: order.number, total: inr(order.total),
    });

    return { orderId: order.id };
  } catch (e: any) {
    return { error: e?.message ?? "We couldn't place your order. Please try again." };
  }
}

function i0(n: number) { return n === 0 ? "0" : String(n); }
