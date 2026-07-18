import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSetting } from "@/lib/shop";
import { inr } from "@/lib/money";

export const dynamic = "force-dynamic";

type Policy = { title: string; intro: string; sections: [string, string][] };

async function buildPolicies(): Promise<Record<string, Policy>> {
  const [freeAbove, fee, codMax, email] = await Promise.all([
    getSetting("freeShippingAbove", "299900"),
    getSetting("shippingFee", "9900"),
    getSetting("codMaxOrder", "1500000"),
    getSetting("supportEmail", "care@brahmavastra.in"),
  ]);
  return {
    shipping: {
      title: "Shipping policy",
      intro: "Every order is packed by hand and dispatched from our Maharashtra studio.",
      sections: [
        ["Charges", `Shipping is complimentary on orders of ${inr(parseInt(freeAbove, 10))} and above. Below that, a flat fee of ${inr(parseInt(fee, 10))} applies, shown clearly at checkout.`],
        ["Timelines", "Orders are dispatched within 24–48 hours (Mon–Sat). Delivery takes 2–3 business days within Maharashtra, 3–5 days for most metros, and 4–6 days for the rest of India. Use the pincode checker on any product page for an estimate."],
        ["Tracking", "Once dispatched, you'll receive the courier name and AWB number by email, and you can track progress live from your account."],
        ["Serviceability", "We currently ship across India. If your pincode is unserviceable, our support team will contact you with alternatives before cancelling and refunding in full."],
      ],
    },
    returns: {
      title: "Returns & exchange policy",
      intro: "If a piece doesn't feel right, we make it right.",
      sections: [
        ["Window", "Returns and exchanges are accepted within 7 days of delivery."],
        ["Condition", "Items must be unworn, unwashed, with all tags intact and in original packaging. Pieces that fail quality inspection on receipt cannot be accepted."],
        ["How it works", "Request a return from your account → order page. Once approved, a reverse pickup is scheduled from your address. After the item passes inspection, refunds are processed within 5–7 business days, or your exchange is dispatched."],
        ["Exceptions", "Items marked final sale and customised pieces are not returnable, except in case of a manufacturing defect."],
      ],
    },
    refund: {
      title: "Refund policy",
      intro: "Refunds are issued to your original payment method.",
      sections: [
        ["Prepaid orders", "Refunds are initiated within 24 hours of return approval or cancellation and typically reflect within 5–7 business days depending on your bank."],
        ["Cash on delivery", "COD refunds are issued to your UPI ID or bank account; our support team will collect the details securely after your return is approved."],
        ["Shipping fees", "Original shipping charges are refunded only when the return is due to our error (wrong or defective item)."],
      ],
    },
    cancellation: {
      title: "Cancellation policy",
      intro: "Changed your mind? Move quickly and it costs nothing.",
      sections: [
        ["Self-serve", "You can cancel from your account any time before the order is packed — while its status is Placed, Payment confirmed, or Being prepared."],
        ["After packing", "Once packed or shipped, an order can no longer be cancelled, but you can refuse delivery or request a return once delivered."],
        ["Refunds", "Prepaid cancellations are refunded in full within 5–7 business days."],
      ],
    },
    privacy: {
      title: "Privacy policy",
      intro: "We collect the minimum, protect it seriously, and never sell it.",
      sections: [
        ["What we collect", "Your name, contact details, delivery addresses and order history — used solely to fulfil orders, provide support, and (with consent) send our newsletter."],
        ["Payments", "Card and UPI details are processed by PCI-DSS compliant gateways (Razorpay/Stripe) and never touch our servers."],
        ["Cookies", "We use strictly necessary cookies for login sessions and your shopping bag. Analytics, if enabled, is anonymised."],
        ["Your rights", `Request a copy or deletion of your data any time by writing to ${email}. We respond within 30 days.`],
      ],
    },
    terms: {
      title: "Terms & conditions",
      intro: "The short, honest version of the fine print.",
      sections: [
        ["Products & pricing", "All prices are in Indian Rupees, inclusive of GST. We take care that product images are accurate; minor variation in colour can occur due to screens and natural fabric dyes."],
        ["Orders", "An order is confirmed when you receive the confirmation email. We reserve the right to cancel orders affected by pricing errors or suspected fraud, with a full refund."],
        [`Cash on delivery`, `COD is available on orders up to ${inr(parseInt(codMax, 10))}.`],
        ["Intellectual property", "All content, designs and imagery on this site belong to BrahmaVastra and may not be reproduced without permission."],
        ["Jurisdiction", "These terms are governed by the laws of India; courts of Maharashtra hold exclusive jurisdiction."],
      ],
    },
    faq: {
      title: "Frequently asked questions",
      intro: "Quick answers to the questions we hear most.",
      sections: [
        ["Do you ship across India?", "Yes — check your pincode on any product page for a delivery estimate."],
        ["Is cash on delivery available?", "Yes, within the COD limit shown at checkout."],
        ["How do I choose my size?", "Every product page includes garment measurements in centimetres. Compare with a similar garment you own — it's more reliable than body measurements."],
        ["Can I exchange for a different size?", "Yes — request an exchange within 7 days of delivery from your account."],
        ["Do the fabrics shrink?", "All garments are pre-washed; expect no more than 2–3% residual shrinkage if care instructions are followed."],
        ["How do I contact support?", "Email or WhatsApp — links are in the footer. We reply within 24 hours, Mon–Sat."],
      ],
    },
    "fabric-care": {
      title: "Fabric care guide",
      intro: "Cared-for cloth outlives trends. A few rules keep it beautiful.",
      sections: [
        ["Cotton & Oxford", "Machine wash cold with like colours, gentle cycle. Line dry in shade. Warm iron while slightly damp for the cleanest finish."],
        ["Linen", "Cold hand wash or gentle machine cycle. Never wring — roll in a towel and hang. Embrace the natural crease; it's the fabric's signature."],
        ["Handloom weaves", "First two washes separately in cold water with mild detergent. Dry flat in shade. Iron on reverse."],
        ["Heavy jersey & knits", "Wash inside-out in cold water. Dry flat to keep the shoulder line. Avoid hangers, which distort knits."],
        ["Trousers & twill", "Machine wash cold, hang by the hem. Steam or iron with a press cloth to protect the surface."],
        ["Universal rules", "No bleach, no tumble drying, no direct-sun drying. Wash less, air more — most garments need airing, not washing."],
      ],
    },
  };
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const policies = await buildPolicies();
  const policy = policies[params.slug];
  return policy ? { title: policy.title, description: policy.intro } : {};
}

export default async function PolicyPage({ params }: { params: { slug: string } }) {
  const policies = await buildPolicies();
  const policy = policies[params.slug];
  if (!policy) notFound();

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <p className="eyebrow">BrahmaVastra</p>
      <h1 className="display mt-2 text-4xl md:text-5xl">{policy.title}</h1>
      <p className="mt-3 font-serifalt text-xl italic text-clay">{policy.intro}</p>
      <div className="stitch my-10" />
      <div className="space-y-8">
        {policy.sections.map(([heading, body]) => (
          <section key={heading}>
            <h2 className="font-display text-xl">{heading}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink/80">{body}</p>
          </section>
        ))}
      </div>
      <p className="mt-12 text-xs text-clay">Last updated: July 2026 · This template content should be reviewed by your legal advisor before going live.</p>
    </div>
  );
}
