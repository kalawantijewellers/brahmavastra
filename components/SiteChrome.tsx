import Link from "next/link";

export function Footer({ whatsapp, address, email }: { whatsapp: string; address: string; email: string }) {
  const rawWhatsapp = whatsapp || "9604702824";
  const normalizedWhatsapp = rawWhatsapp.replace(/^\+?91/, "").replace(/\D/g, "");
  const waNumber = normalizedWhatsapp.startsWith("91") ? normalizedWhatsapp : `91${normalizedWhatsapp || "9604702824"}`;
  const waLink = `https://wa.me/${waNumber}?text=${encodeURIComponent("Namaste, I have a question about BrahmaVastra")}`;

  return (
    <footer className="relative border-t border-ink/10 bg-ivory text-ink">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 md:grid-cols-4 lg:px-8">
        <div>
          <p className="font-display text-xl tracking-[0.18em]">BRAHMA<span className="text-copper">VASTRA</span></p>
          <p className="mt-4 text-sm text-clay">Bold cloth. Indian soul.</p>
          <p className="mt-4 text-sm text-ink/50">{address}</p>
          <form action="/api/newsletter" method="post" className="mt-6 flex max-w-[280px] border-b border-ink/40">
            <input type="email" name="email" required placeholder="Email"
              className="flex-1 bg-transparent py-2.5 text-sm text-ink placeholder:text-ink/35 focus:outline-none"
              aria-label="Email for newsletter" />
            <button className="px-2 text-ink transition-colors hover:text-copper" aria-label="Subscribe">→</button>
          </form>
        </div>
        <FooterCol title="Shop" links={[["New arrivals", "/shop?new=1"], ["Best sellers", "/shop?best=1"], ["Shirts", "/shop?category=shirts"], ["Trousers", "/shop?category=trousers"], ["Heritage Edit", "/shop?category=heritage-edit"]]} />
        <FooterCol title="Care" links={[["Contact us", "/contact"], ["Size guide", "/size-guide"], ["Shipping policy", "/policies/shipping"], ["Returns & exchange", "/policies/returns"], ["FAQ", "/policies/faq"], ["Fabric care guide", "/policies/fabric-care"]]} />
        <FooterCol title="Company" links={[["About BrahmaVastra", "/about"], ["Privacy policy", "/policies/privacy"], ["Terms & conditions", "/policies/terms"], ["Refund policy", "/policies/refund"], ["Cancellation policy", "/policies/cancellation"]]} />
      </div>
      <div className="border-t border-ink/10 px-6 py-5 text-center text-xs text-ink/40">
        © {new Date().getFullYear()} BrahmaVastra · Made in India · {email}
      </div>
      <a
        href={waLink}
        target="_blank" rel="noopener noreferrer"
        className="fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#1f8a5b] text-[#fff] shadow-lg transition-transform hover:scale-105"
        aria-label="Chat with us on WhatsApp"
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.2 1.2-1.7 1.2-.4.1-1 .1-1.6-.1a13 13 0 0 1-5.8-5.1c-.6-1-1-2.2-1-2.9 0-.6.3-1.4.8-1.8.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .6l-.4.6c-.1.2-.3.4-.1.7.2.4.8 1.4 1.8 2.2 1.2 1.1 2.2 1.4 2.5 1.6.3.1.5.1.7-.1l.7-.9c.2-.3.4-.2.7-.1l1.8.9c.3.1.5.2.5.4.1 0 .1.3-.1.6Z"/></svg>
      </a>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <nav aria-label={title}>
      <p className="eyebrow mb-4">{title}</p>
      <ul className="space-y-2.5">
        {links.map(([label, href]) => (
          <li key={href}><Link href={href} className="text-sm text-ink/60 hover:text-copper">{label}</Link></li>
        ))}
      </ul>
    </nav>
  );
}

export function NewsletterBand() {
  return (
    <section className="relative bg-sand">
      <div className="stitch" />
      <div className="mx-auto max-w-3xl px-6 py-16 text-center">
        <p className="eyebrow">The house journal</p>
        <h2 className="display mt-3 text-2xl md:text-3xl">First to know. Never spammed.</h2>
        <p className="mt-3 text-sm text-clay">New drops, fabric stories and private previews — one letter a month.</p>
        <form action="/api/newsletter" method="post" className="mx-auto mt-8 flex max-w-md gap-2">
          <input type="email" name="email" required placeholder="Your email" className="field" aria-label="Email for newsletter" />
          <button className="btn-ink">Join</button>
        </form>
      </div>
    </section>
  );
}
