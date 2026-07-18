import Link from "next/link";
import { getAdmin, can } from "@/lib/auth";
import { adminLogoutAction } from "@/app/actions/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin" };

const NAV: [string, string, string][] = [
  ["Dashboard", "/admin", "*"],
  ["Products", "/admin/products", "products"],
  ["Inventory", "/admin/inventory", "inventory"],
  ["Orders", "/admin/orders", "orders"],
  ["Coupons", "/admin/coupons", "coupons"],
  ["Categories", "/admin/categories", "categories"],
  ["Content", "/admin/content", "content"],
  ["Reviews", "/admin/reviews", "reviews"],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin();
  // The login page renders without chrome; everything else requires a session.
  if (!admin) return <>{children}</>;

  return (
    <div className="min-h-screen bg-ivory">
      <div className="flex">
        <aside className="sticky top-0 hidden h-screen w-56 flex-col border-r border-ink/10 bg-sand text-ink md:flex">
          <div className="border-b border-ink/10 p-5">
            <p className="font-display tracking-[0.18em]">BRAHMA<span className="text-copper">VASTRA</span></p>
            <p className="mt-1 text-[10px] uppercase tracking-widest2 text-clay">Admin panel</p>
          </div>
          <nav className="flex-1 space-y-0.5 p-3" aria-label="Admin">
            {NAV.filter(([, , perm]) => perm === "*" || can(admin.role, perm)).map(([label, href]) => (
              <Link key={href} href={href}
                className="block px-3 py-2 text-sm text-ink/80 transition-colors hover:bg-copper hover:text-black">
                {label}
              </Link>
            ))}
          </nav>
          <div className="border-t border-ink/10 p-4 text-xs">
            <p className="font-medium">{admin.name}</p>
            <p className="text-clay">{admin.role.replaceAll("_", " ")}</p>
            <div className="mt-3 flex gap-3">
              <Link href="/" className="text-ink/60 underline hover:text-copper">View store</Link>
              <form action={adminLogoutAction}><button className="text-ink/60 underline hover:text-copper">Log out</button></form>
            </div>
          </div>
        </aside>
        <main className="min-w-0 flex-1 p-6 lg:p-10">{children}</main>
      </div>
    </div>
  );
}
