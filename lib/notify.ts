import "server-only";

/**
 * Notification layer — integration-ready.
 * In development, notifications log to the server console.
 * To go live: implement `deliverEmail` with Resend/SendGrid and
 * `deliverSms` with MSG91/Twilio using the env vars in .env.example.
 */

type TemplateKey =
  | "welcome" | "verify_email" | "password_reset"
  | "order_confirmation" | "payment_confirmation" | "order_shipped"
  | "out_for_delivery" | "order_delivered" | "order_cancelled"
  | "return_requested" | "return_approved" | "return_rejected"
  | "refund_initiated" | "refund_completed"
  | "abandoned_cart" | "back_in_stock" | "low_stock_admin";

export const TEMPLATES: Record<TemplateKey, { subject: string; body: (d: Record<string, string>) => string }> = {
  welcome: { subject: "Welcome to BrahmaVastra", body: d => `Namaste ${d.name},\n\nYour account is ready. Cloth, treated as sacred — welcome to the house.\n\n— BrahmaVastra` },
  verify_email: { subject: "Verify your email", body: d => `Hello ${d.name}, verify your email using this link: ${d.link}` },
  password_reset: { subject: "Reset your password", body: d => `Use this link to reset your password: ${d.link}. It expires in 30 minutes.` },
  order_confirmation: { subject: "Order confirmed — {number}", body: d => `Thank you, ${d.name}. Order ${d.number} for ${d.total} is confirmed. Track it anytime from your account.` },
  payment_confirmation: { subject: "Payment received — {number}", body: d => `We've received your payment of ${d.total} for order ${d.number}.` },
  order_shipped: { subject: "Your order is on its way", body: d => `Order ${d.number} has shipped via ${d.courier}. Tracking: ${d.tracking}` },
  out_for_delivery: { subject: "Out for delivery today", body: d => `Order ${d.number} is out for delivery.` },
  order_delivered: { subject: "Delivered — we hope it fits beautifully", body: d => `Order ${d.number} was delivered. Exchanges are easy within 7 days.` },
  order_cancelled: { subject: "Order cancelled — {number}", body: d => `Order ${d.number} has been cancelled. Any payment will be refunded in 5–7 business days.` },
  return_requested: { subject: "Return request received", body: d => `We've received your return request for order ${d.number}. We'll review it within 24 hours.` },
  return_approved: { subject: "Return approved — pickup scheduled", body: d => `Your return for order ${d.number} is approved. Keep the item packed with tags intact.` },
  return_rejected: { subject: "Update on your return request", body: d => `Your return request for order ${d.number} could not be approved. Reply to this email for help.` },
  refund_initiated: { subject: "Refund initiated", body: d => `A refund of ${d.amount} for order ${d.number} has been initiated.` },
  refund_completed: { subject: "Refund completed", body: d => `Your refund of ${d.amount} for order ${d.number} is complete.` },
  abandoned_cart: { subject: "Your selection is waiting", body: d => `The pieces you chose are still reserved in spirit. Complete your order: ${d.link}` },
  back_in_stock: { subject: "Back in stock", body: d => `${d.product} is back in your size.` },
  low_stock_admin: { subject: "Low stock alert", body: d => `${d.sku} is down to ${d.stock} units.` },
};

export async function notify(template: TemplateKey, to: string, data: Record<string, string>) {
  const t = TEMPLATES[template];
  const subject = t.subject.replace("{number}", data.number ?? "");
  const body = t.body(data);
  if (process.env.EMAIL_API_KEY) {
    // TODO: wire to Resend:
    // await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${process.env.EMAIL_API_KEY}` }, body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, text: body }) })
  }
  console.log(`[notify:${template}] → ${to}\n${subject}\n${body}\n`);
}
