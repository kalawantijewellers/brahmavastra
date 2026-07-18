export const STATUS_LABELS: Record<string, string> = {
  PLACED: "Order placed",
  PAYMENT_CONFIRMED: "Payment confirmed",
  PROCESSING: "Being prepared",
  PACKED: "Packed",
  SHIPPED: "Shipped",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  RETURN_REQUESTED: "Return requested",
  RETURNED: "Returned",
  REFUND_INITIATED: "Refund initiated",
  REFUND_COMPLETED: "Refund completed",
};

export function OrderTimeline({ events }: { events: { id: string; status: string; note: string; createdAt: Date }[] }) {
  return (
    <ol className="relative space-y-6 border-l border-copper/40 pl-6">
      {events.map(e => (
        <li key={e.id} className="relative">
          <span className="absolute -left-[30px] top-1 h-2.5 w-2.5 rounded-full bg-copper" aria-hidden />
          <p className="font-medium">{STATUS_LABELS[e.status] ?? e.status}</p>
          {e.note && <p className="text-sm text-clay">{e.note}</p>}
          <p className="text-xs text-clay">
            {new Date(e.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
          </p>
        </li>
      ))}
    </ol>
  );
}
