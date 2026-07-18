"use client";

import { useState } from "react";
import { useFormState } from "react-dom";
import {
  changePasswordAction, deleteAddressAction, logoutAction,
  saveAddressAction, updateProfileAction,
} from "@/app/actions/auth";
import { FormButton } from "./FormButton";

export function LogoutButton() {
  return (
    <form action={logoutAction}>
      <button className="text-xs uppercase tracking-widest2 text-clay underline hover:text-copper">Log out</button>
    </form>
  );
}

export function ProfileForm({ name, phone }: { name: string; phone: string }) {
  const [state, action] = useFormState(updateProfileAction, {});
  return (
    <form action={action} className="space-y-4">
      <div><label className="label" htmlFor="p-name">Name</label><input id="p-name" name="name" defaultValue={name} className="field" required /></div>
      <div><label className="label" htmlFor="p-phone">Mobile</label><input id="p-phone" name="phone" defaultValue={phone} className="field" /></div>
      {state.error && <p role="alert" className="text-sm text-blood">{state.error}</p>}
      {state.ok && <p role="status" className="text-sm text-copper">Saved.</p>}
      <FormButton className="btn-ghost">Save profile</FormButton>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useFormState(changePasswordAction, {});
  return (
    <form action={action} className="space-y-4">
      <div><label className="label" htmlFor="pw-cur">Current password</label><input id="pw-cur" name="current" type="password" className="field" required autoComplete="current-password" /></div>
      <div><label className="label" htmlFor="pw-new">New password</label><input id="pw-new" name="next" type="password" className="field" required minLength={8} autoComplete="new-password" /></div>
      {state.error && <p role="alert" className="text-sm text-blood">{state.error}</p>}
      {state.ok && <p role="status" className="text-sm text-copper">Password updated.</p>}
      <FormButton className="btn-ghost">Change password</FormButton>
    </form>
  );
}

type Addr = { id: string; label: string; name: string; phone: string; line1: string; line2: string; city: string; state: string; pincode: string };

export function AddressBook({ addresses }: { addresses: Addr[] }) {
  const [editing, setEditing] = useState<Addr | null | "new">(null);
  const [state, action] = useFormState(saveAddressAction, {});

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        {addresses.map(a => (
          <div key={a.id} className="border border-ink/10 bg-white/50 p-4 text-sm">
            <p className="eyebrow">{a.label}</p>
            <p className="mt-2 font-medium">{a.name}</p>
            <p className="text-ink/75">{a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}, {a.state} — {a.pincode}<br />{a.phone}</p>
            <div className="mt-3 flex gap-3">
              <button onClick={() => setEditing(a)} className="text-xs uppercase tracking-widest2 text-copper underline">Edit</button>
              <button onClick={() => deleteAddressAction(a.id)} className="text-xs uppercase tracking-widest2 text-clay underline">Delete</button>
            </div>
          </div>
        ))}
      </div>
      {editing === null ? (
        <button onClick={() => setEditing("new")} className="btn-ghost mt-5">Add address</button>
      ) : (
        <form action={action} className="mt-6 grid gap-4 border border-ink/10 bg-white/50 p-5 sm:grid-cols-2">
          {editing !== "new" && <input type="hidden" name="id" value={editing.id} />}
          <F n="label" l="Label (Home / Office)" d={editing === "new" ? "Home" : editing.label} />
          <F n="name" l="Recipient name" d={editing === "new" ? "" : editing.name} />
          <F n="phone" l="Mobile" d={editing === "new" ? "" : editing.phone} />
          <F n="pincode" l="Pincode" d={editing === "new" ? "" : editing.pincode} />
          <F n="line1" l="Address line 1" d={editing === "new" ? "" : editing.line1} full />
          <F n="line2" l="Address line 2" d={editing === "new" ? "" : editing.line2} full req={false} />
          <F n="city" l="City" d={editing === "new" ? "" : editing.city} />
          <F n="state" l="State" d={editing === "new" ? "" : editing.state} />
          {state.error && <p role="alert" className="text-sm text-blood sm:col-span-2">{state.error}</p>}
          <div className="flex gap-3 sm:col-span-2">
            <FormButton className="btn-ink">Save address</FormButton>
            <button type="button" onClick={() => setEditing(null)} className="btn-ghost">Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}

function F({ n, l, d, full, req = true }: { n: string; l: string; d: string; full?: boolean; req?: boolean }) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <label className="label" htmlFor={`a-${n}`}>{l}</label>
      <input id={`a-${n}`} name={n} defaultValue={d} required={req} className="field" />
    </div>
  );
}
