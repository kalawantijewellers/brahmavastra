"use client";

import { useEffect, useState } from "react";

/**
 * Cinematic intro: full-screen ENTER splash shown once per browser session.
 * Skippable, keyboard-accessible, and skipped entirely for reduced-motion users.
 */
export function Splash() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && !sessionStorage.getItem("bv_entered")) setShow(true);
  }, []);

  function enter() {
    sessionStorage.setItem("bv_entered", "1");
    setShow(false);
  }

  if (!show) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome — press enter to open the store"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-ivory"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/banners/hero-1.svg" alt="" aria-hidden
        className="absolute inset-0 h-full w-full object-cover opacity-30" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-ivory/40 to-ivory" />

      <button
        onClick={enter}
        className="absolute right-5 top-5 rounded-full border border-ink/50 px-5 py-2 text-[12px] uppercase tracking-widest2 text-ink transition-colors hover:border-copper hover:text-copper"
      >
        Skip
      </button>

      <button onClick={enter} className="splash-enter relative z-10 font-display uppercase text-ink" autoFocus>
        Enter
      </button>

      <p className="absolute bottom-10 left-1/2 -translate-x-1/2 text-[11px] uppercase tracking-widest2 text-clay">
        BrahmaVastra · Est. Maharashtra
      </p>
    </div>
  );
}
