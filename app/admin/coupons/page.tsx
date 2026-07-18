import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { inr } from "@/lib/money";
import { CouponForm } from "@/components/admin/AdminForms";
import { deleteCouponAction } from "@/app/actions/admin";

export const dynamic = "force-dynamic";

export default async function AdminCoupons() {
  await requireAdminPage();
  const coupons = await db.coupon.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div>
      <h1 className="font-display text-3xl">Coupons</h1>
      <div className="admin-card mt-5 overflow-x-auto !p-0">
        <table className="w-full min-w-[720px]">
          <thead className="bg-sand"><tr>
            <th className="admin-th">Code</th><th className="admin-th">Type</th><th className="admin-th">Value</th>
            <th className="admin-th">Min order</th><th className="admin-th">Used</th><th className="admin-th">Active</th><th className="admin-th text-right">Actions</th>
          </tr></thead>
          <tbody className="divide-y divide-ink/10">
            {coupons.map(c => (
              <tr key={c.id}>
                <td className="admin-td font-semibold">{c.code}</td>
                <td className="admin-td text-xs uppercase text-clay">{c.kind.replaceAll("_", " ")}</td>
                <td className="admin-td">{c.kind === "PERCENT" ? `${c.value}%` : c.kind === "FIXED" ? inr(c.value) : "—"}</td>
                <td className="admin-td">{c.minOrder ? inr(c.minOrder) : "—"}</td>
                <td className="admin-td">{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ""}</td>
                <td className="admin-td">{c.isActive ? <span className="text-copper">Yes</span> : <span className="text-clay">No</span>}</td>
                <td className="admin-td text-right">
                  <form action={deleteCouponAction.bind(null, c.id)}>
                    <button className="text-xs uppercase tracking-widest2 text-blood/80 hover:text-blood">Delete</button>
                  </form>
                </td>
              </tr>
            ))}
            {coupons.length === 0 && <tr><td colSpan={7} className="admin-td text-clay">No coupons yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="mt-8"><CouponForm /></div>
      <p className="mt-3 text-xs text-clay">To edit an existing coupon, create it again with the same code — it will be updated in place.</p>
    </div>
  );
}
