"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useFormState } from "react-dom";
import { cancelOrderAction, requestReturnAction } from "@/app/actions/orders";
import { FormButton } from "./FormButton";

export function CancelOrder({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  if (!confirming) {
    return <button onClick={() => setConfirming(true)} className="btn-ghost w-full">Cancel this order</button>;
  }
  return (
    <div className="border border-blood/30 bg-blood/5 p-5">
      <p className="text-sm">Cancel this order? Stock will be released and any payment refunded in 5–7 business days.</p>
      {error && <p role="alert" className="mt-2 text-sm text-blood">{error}</p>}
      <div className="mt-4 flex gap-3">
        <button disabled={pending} className="btn-ink disabled:opacity-50"
          onClick={() => start(async () => {
            const r = await cancelOrderAction(orderId);
            if (r.error) {
              setError(r.error);
            } else {
              router.refresh();
            }
          })}>
          {pending ? "Cancelling…" : "Yes, cancel order"}
        </button>
        <button onClick={() => setConfirming(false)} className="btn-ghost">Keep order</button>
      </div>
    </div>
  );
}

export function ReturnRequestForm({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, action] = useFormState(requestReturnAction, {});

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [router, state.ok]);

  if (state.ok) return <p role="status" className="border border-copper/40 bg-sand p-4 text-sm">Return request received — we'll review it within 24 hours.</p>;
  if (!open) return <button onClick={() => setOpen(true)} className="btn-ghost w-full">Request return / exchange</button>;

  return (
    <form action={action} className="space-y-4 border border-ink/10 bg-white/60 p-5">
      <input type="hidden" name="orderId" value={orderId} />
      <div>
        <label className="label" htmlFor="ret-kind">I would like a</label>
        <select id="ret-kind" name="kind" className="field">
          <option value="RETURN">Return & refund</option>
          <option value="EXCHANGE">Exchange (size/colour)</option>
        </select>
      </div>
      <div>
        <label className="label" htmlFor="ret-reason">Reason</label>
        <select id="ret-reason" name="reason" className="field" required>
          <option value="">Choose a reason…</option>
          <option>Size doesn't fit</option>
          <option>Different from images</option>
          <option>Quality issue / defect</option>
          <option>Wrong item received</option>
          <option>Changed my mind</option>
        </select>
      </div>
      <div>
        <label className="label" htmlFor="ret-detail">Details (optional)</label>
        <textarea id="ret-detail" name="detail" rows={3} className="field" />
      </div>
      {state.error && <p role="alert" className="text-sm text-blood">{state.error}</p>}
      <div className="flex gap-3">
        <FormButton className="btn-ink">Submit request</FormButton>
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost">Cancel</button>
      </div>
    </form>
  );
}
