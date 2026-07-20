import { getSetting } from "@/lib/shop";

export const dynamic = "force-dynamic";
export const metadata = { title: "Contact us" };

export default async function ContactPage() {
  const [email, whatsapp, address] = await Promise.all([
    getSetting("supportEmail", "care@brahmavastra.in"),
    getSetting("whatsapp", "9604702824"),
    getSetting("storeAddress"),
  ]);
  return (
    <div className="mx-auto max-w-3xl px-6 py-16 text-center">
      <p className="eyebrow">We're listening</p>
      <h1 className="display mt-2 text-4xl md:text-5xl">Contact us</h1>
      <div className="stitch my-10" />
      <div className="grid gap-6 text-left sm:grid-cols-2">
        <div className="border border-ink/10 bg-white/50 p-6">
          <p className="eyebrow">Email</p>
          <a href={`mailto:${email}`} className="mt-2 block font-display text-lg hover:text-copper">{email}</a>
          <p className="mt-1 text-sm text-clay">Replies within 24 hours, Mon–Sat.</p>
        </div>
        <div className="border border-ink/10 bg-white/50 p-6">
          <p className="eyebrow">WhatsApp</p>
          <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="mt-2 block font-display text-lg hover:text-copper">+{whatsapp}</a>
          <p className="mt-1 text-sm text-clay">10am – 7pm IST, Mon–Sat.</p>
        </div>
        <div className="border border-ink/10 bg-white/50 p-6 sm:col-span-2">
          <p className="eyebrow">Studio</p>
          <p className="mt-2 text-sm text-ink/80">{address}</p>
        </div>
      </div>
    </div>
  );
}
