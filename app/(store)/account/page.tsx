import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCustomer } from "@/lib/auth";
import { inr } from "@/lib/money";
import { STATUS_LABELS } from "@/components/OrderTimeline";
import { AddressBook, LogoutButton, PasswordForm, ProfileForm } from "@/components/Account";

export const dynamic = "force-dynamic";
export const metadata = { title: "My account" };

export default async function AccountPage() {
  const customer = await getCustomer();
  if (!customer) redirect("/login?next=/account");

  const [orders, addresses] = await Promise.all([
    db.order.findMany({ where: { customerId: customer.id }, orderBy: { createdAt: "desc" }, include: { items: true } }),
    db.address.findMany({ where: { customerId: customer.id } }),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Your account</p>
          <h1 className="display mt-2 text-4xl">Namaste, {customer.name.split(" ")[0]}</h1>
        </div>
        <LogoutButton />
      </div>

      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_360px]">
        {/* Orders */}
        <section>
          <h2 className="font-display text-2xl">Orders</h2>
          {orders.length === 0 ? (
            <div className="mt-6 border border-ink/10 bg-white/50 p-8 text-center">
              <p className="font-serifalt text-xl italic text-clay">No orders yet.</p>
              <Link href="/shop" className="btn-ink mt-4">Start shopping</Link>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {orders.map(o => (
                <Link key={o.id} href={`/account/orders/${o.id}`}
                  className="block border border-ink/10 bg-white/50 p-5 transition-colors hover:border-copper">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{o.number}</p>
                    <span className="bg-sand px-2.5 py-1 text-[11px] font-semibold uppercase tracking-widest2">
                      {STATUS_LABELS[o.status] ?? o.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-clay">
                    {new Date(o.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })} · {o.items.length} item{o.items.length !== 1 && "s"} · {inr(o.total)}
                  </p>
                  <p className="mt-1 truncate text-sm text-ink/70">{o.items.map(i => i.productName).join(", ")}</p>
                </Link>
              ))}
            </div>
          )}

          <h2 className="mt-12 font-display text-2xl">Addresses</h2>
          <div className="mt-5"><AddressBook addresses={addresses} /></div>
        </section>

        {/* Profile */}
        <aside className="space-y-8">
          <div className="border border-ink/10 bg-white/60 p-6">
            <h2 className="font-display text-lg">Profile</h2>
            <p className="mt-1 text-sm text-clay">{customer.email}</p>
            <div className="mt-4"><ProfileForm name={customer.name} phone={customer.phone ?? ""} /></div>
          </div>
          <div className="border border-ink/10 bg-white/60 p-6">
            <h2 className="font-display text-lg">Password</h2>
            <div className="mt-4"><PasswordForm /></div>
          </div>
        </aside>
      </div>
    </div>
  );
}
