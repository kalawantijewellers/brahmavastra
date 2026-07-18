"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCustomer } from "@/lib/auth";
import { notify } from "@/lib/notify";

async function ownOrder(orderId: string) {
  const customer = await getCustomer();
  if (!customer) return null;
  return db.order.findFirst({ where: { id: orderId, customerId: customer.id } });
}

export async function cancelOrderAction(orderId: string): Promise<{ error?: string }> {
  const order = await ownOrder(orderId);
  if (!order) return { error: "Order not found." };
  if (!["PLACED", "PAYMENT_CONFIRMED", "PROCESSING"].includes(order.status))
    return { error: "This order has already been packed and can no longer be cancelled. You can request a return after delivery." };

  await db.$transaction(async tx => {
    const items = await tx.orderItem.findMany({ where: { orderId } });
    for (const item of items) {
      await tx.variant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } });
      await tx.inventoryMovement.create({ data: { variantId: item.variantId, change: item.quantity, reason: "CANCEL", note: order.number } });
    }
    await tx.order.update({ where: { id: orderId }, data: { status: "CANCELLED" } });
    await tx.orderEvent.create({ data: { orderId, status: "CANCELLED", note: "Cancelled by customer" } });
  });
  const customer = await getCustomer();
  await notify("order_cancelled", customer!.email, { number: order.number });
  revalidatePath(`/account/orders/${orderId}`);
  return {};
}

export async function requestReturnAction(_prev: { error?: string; ok?: boolean }, formData: FormData): Promise<{ error?: string; ok?: boolean }> {
  const orderId = String(formData.get("orderId"));
  const order = await ownOrder(orderId);
  if (!order) return { error: "Order not found." };
  if (order.status !== "DELIVERED") return { error: "Returns can be requested once the order is delivered." };
  const kind = String(formData.get("kind")) === "EXCHANGE" ? "EXCHANGE" : "RETURN";
  const reason = String(formData.get("reason") ?? "").trim();
  if (!reason) return { error: "Please choose a reason." };

  await db.$transaction([
    db.returnRequest.create({ data: { orderId, kind, reason, detail: String(formData.get("detail") ?? "") } }),
    db.order.update({ where: { id: orderId }, data: { status: "RETURN_REQUESTED" } }),
    db.orderEvent.create({ data: { orderId, status: "RETURN_REQUESTED", note: `${kind}: ${reason}` } }),
  ]);
  const customer = await getCustomer();
  await notify("return_requested", customer!.email, { number: order.number });
  revalidatePath(`/account/orders/${orderId}`);
  return { ok: true };
}

export async function submitReviewAction(_prev: { error?: string; ok?: boolean }, formData: FormData): Promise<{ error?: string; ok?: boolean }>  {
  const customer = await getCustomer();
  const productId = String(formData.get("productId"));
  const rating = parseInt(String(formData.get("rating")), 10);
  const body = String(formData.get("body") ?? "").trim();
  const name = customer?.name ?? String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Please enter your name." };
  if (!rating || rating < 1 || rating > 5) return { error: "Please choose a rating." };
  if (body.length < 10) return { error: "Please write a few words about the product." };

  const verified = customer
    ? (await db.orderItem.count({ where: { order: { customerId: customer.id, status: "DELIVERED" }, variant: { productId } } })) > 0
    : false;

  await db.review.create({
    data: {
      productId, customerId: customer?.id ?? null, name, rating,
      title: String(formData.get("title") ?? ""), body, isVerified: verified,
    },
  });
  return { ok: true };
}
