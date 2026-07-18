import { db } from "@/lib/db";
import { getCustomer } from "@/lib/auth";
import { getSetting } from "@/lib/shop";
import { CartProvider } from "@/components/CartContext";
import { Header } from "@/components/Header";
import { Footer } from "@/components/SiteChrome";
import { Splash } from "@/components/Splash";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [categories, announcement, whatsapp, address, email, customer] = await Promise.all([
    db.category.findMany({ where: { isActive: true, parentId: null }, orderBy: { sortOrder: "asc" }, select: { name: true, slug: true } }),
    getSetting("announcement"),
    getSetting("whatsapp", "919999900000"),
    getSetting("storeAddress"),
    getSetting("supportEmail", "care@brahmavastra.in"),
    getCustomer(),
  ]);

  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "BrahmaVastra",
    url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
    address: { "@type": "PostalAddress", streetAddress: address, addressCountry: "IN" },
  };

  return (
    <CartProvider>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }} />
      <Splash />
      <Header categories={categories} announcement={announcement} loggedIn={!!customer} />
      <main id="main">{children}</main>
      <Footer whatsapp={whatsapp} address={address} email={email} />
    </CartProvider>
  );
}
