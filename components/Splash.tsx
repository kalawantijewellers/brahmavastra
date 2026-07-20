"use client";

import { useEffect, useState } from "react";

/**
 * Cinematic intro: full-screen ENTER splash shown once per browser session.
 * A looping background video plays until the user enters the store, then the splash fades out.
 */
export function Splash() {
  const [show, setShow] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && !sessionStorage.getItem("bv_entered")) setShow(true);
  }, []);

  function enter() {
    sessionStorage.setItem("bv_entered", "1");
    setIsExiting(true);
    window.setTimeout(() => setShow(false), 600);
  }

  if (!show) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome — press enter to open the store"
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-black transition-opacity duration-700 ${isExiting ? "opacity-0" : "opacity-100"}`}
    >
      <video
        autoPlay
        loop
        muted
        playsInline
        className="absolute inset-0 h-full w-full object-cover"
        poster="/videos/intro.mp4"
      >
        <source src="/videos/intro.mp4" type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(10,10,14,0.9),rgba(28,18,24,0.75),rgba(0,0,0,0.88))]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.2),transparent_55%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(255,120,60,0.18),transparent_30%)]" />

      <button
        onClick={enter}
        className="absolute right-5 top-5 z-20 rounded-full border border-white/60 bg-white/10 px-5 py-2 text-[12px] uppercase tracking-widest2 text-white backdrop-blur-sm transition-colors hover:border-copper hover:text-copper"
      >
        Skip
      </button>

      <button onClick={enter} className="splash-enter relative z-10 font-display uppercase text-white drop-shadow-[0_0_25px_rgba(0,0,0,0.55)]" autoFocus>
        Enter
      </button>

      <p className="absolute bottom-10 left-1/2 -translate-x-1/2 z-10 text-[11px] uppercase tracking-widest2 text-white/80">
        BrahmaVastra · Est. Maharashtra
      </p>
    </div>
  );
}
