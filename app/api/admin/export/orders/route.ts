import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAdmin, can } from "@/lib/auth";

/** CSV export of orders for accounting / logistics. */
export async function GET() {
  const admin = await getAdmin();
  if (!admin || !can(admin.role, "orders")) return new NextResponse("Unauthorized", { status: 401 });

  const orders = await db.order.findMany({ orderBy: { createdAt: "desc" }, include: { items: true, customer: true } });
  const esc = (s: unknown) => `"${String(s ?? "").replaceAll('"', '""')}"`;
  const rows = [
    ["Order", "Date", "Status", "Payment", "PaymentStatus", "Customer", "Email", "Phone", "City", "State", "Pincode", "Items", "Subtotal", "Discount", "Shipping", "Total"].join(","),
    ...orders.map(o => [
      o.number,
      o.createdAt.toISOString().slice(0, 10),
      o.status, o.paymentMethod, o.paymentStatus,
      esc(o.shippingName),
      esc(o.customer?.email ?? o.guestEmail),
      esc(o.shippingPhone),
      esc(o.shippingCity), esc(o.shippingState), o.shippingPin,
      esc(o.items.map(i => `${i.sku} x${i.quantity}`).join("; ")),
      (o.subtotal / 100).toFixed(2), (o.discount / 100).toFixed(2),
      (o.shippingFee / 100).toFixed(2), (o.total / 100).toFixed(2),
    ].join(",")),
  ];
  return new NextResponse(rows.join("\n"), {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="brahmavastra-orders-${Date.now()}.csv"`,
    },
  });
}
