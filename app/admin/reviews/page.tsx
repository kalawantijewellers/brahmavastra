import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { moderateReviewAction } from "@/app/actions/admin";

export const dynamic = "force-dynamic";

export default async function AdminReviews() {
  await requireAdminPage();
  const [pending, approved] = await Promise.all([
    db.review.findMany({ where: { isApproved: false }, orderBy: { createdAt: "desc" }, include: { product: { select: { name: true } } } }),
    db.review.findMany({ where: { isApproved: true }, orderBy: { createdAt: "desc" }, take: 30, include: { product: { select: { name: true } } } }),
  ]);

  return (
    <div>
      <h1 className="font-display text-3xl">Reviews</h1>

      <h2 className="mt-6 font-display text-xl">Awaiting moderation ({pending.length})</h2>
      <div className="mt-3 space-y-4">
        {pending.length === 0 && <p className="text-sm text-clay">Nothing waiting — nice.</p>}
        {pending.map(r => (
          <div key={r.id} className="admin-card">
            <p className="text-xs uppercase tracking-widest2 text-clay">{r.product.name}</p>
            <p className="mt-1 text-copper">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)} <span className="ml-2 text-ink">{r.title}</span></p>
            <p className="mt-1 text-sm text-ink/80">{r.body}</p>
            <p className="mt-1 text-xs text-clay">— {r.name}{r.isVerified && " · verified buyer"}</p>
            <div className="mt-3 flex gap-2">
              <form action={moderateReviewAction.bind(null, r.id, true)}><button className="btn-ink !px-4 !py-2">Approve</button></form>
              <form action={moderateReviewAction.bind(null, r.id, false)}><button className="btn-ghost !px-4 !py-2">Reject & delete</button></form>
            </div>
          </div>
        ))}
      </div>

      <h2 className="mt-10 font-display text-xl">Recently approved</h2>
      <div className="mt-3 space-y-3">
        {approved.map(r => (
          <div key={r.id} className="border border-ink/10 bg-white p-4 text-sm">
            <p className="text-xs uppercase tracking-widest2 text-clay">{r.product.name} · {"★".repeat(r.rating)}</p>
            <p className="mt-1">{r.body}</p>
            <div className="mt-2">
              <form action={moderateReviewAction.bind(null, r.id, false)}>
                <button className="text-xs uppercase tracking-widest2 text-blood/80 hover:text-blood">Remove</button>
              </form>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
