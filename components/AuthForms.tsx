"use client";

import Link from "next/link";
import { useFormState } from "react-dom";
import { loginAction, registerAction } from "@/app/actions/auth";
import { FormButton } from "./FormButton";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useFormState(loginAction, {});
  return (
    <form action={action} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <div><label className="label" htmlFor="l-email">Email</label>
        <input id="l-email" name="email" type="email" required autoComplete="email" className="field" /></div>
      <div><label className="label" htmlFor="l-pass">Password</label>
        <input id="l-pass" name="password" type="password" required autoComplete="current-password" className="field" /></div>
      {state.error && <p role="alert" className="text-sm text-blood">{state.error}</p>}
      <FormButton>Log in</FormButton>
      <p className="text-center text-sm text-clay">New to the house? <Link href="/register" className="text-copper underline">Create an account</Link></p>
    </form>
  );
}

export function RegisterForm() {
  const [state, action] = useFormState(registerAction, {});
  return (
    <form action={action} className="space-y-4">
      <div><label className="label" htmlFor="r-name">Full name</label>
        <input id="r-name" name="name" required autoComplete="name" className="field" /></div>
      <div><label className="label" htmlFor="r-email">Email</label>
        <input id="r-email" name="email" type="email" required autoComplete="email" className="field" /></div>
      <div><label className="label" htmlFor="r-phone">Mobile number</label>
        <input id="r-phone" name="phone" required inputMode="numeric" autoComplete="tel" placeholder="10-digit number" className="field" /></div>
      <div><label className="label" htmlFor="r-pass">Password</label>
        <input id="r-pass" name="password" type="password" required minLength={8} autoComplete="new-password" className="field" />
        <p className="mt-1 text-xs text-clay">At least 8 characters.</p></div>
      {state.error && <p role="alert" className="text-sm text-blood">{state.error}</p>}
      <FormButton>Create account</FormButton>
      <p className="text-center text-sm text-clay">Already with us? <Link href="/login" className="text-copper underline">Log in</Link></p>
    </form>
  );
}
