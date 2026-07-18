"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

export function FormButton({ children, className = "btn-ink w-full" }: { children: ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${className} disabled:opacity-50`} aria-busy={pending}>
      {pending ? "Please wait…" : children}
    </button>
  );
}
