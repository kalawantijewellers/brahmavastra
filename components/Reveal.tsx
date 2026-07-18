"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Scroll-triggered reveal. Respects prefers-reduced-motion via CSS. */
export function Reveal({ children, stagger = false, className = "" }: { children: ReactNode; stagger?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      entries => entries.forEach(e => e.isIntersecting && e.target.classList.add("is-visible")),
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`${stagger ? "reveal-stagger" : "reveal"} ${className}`}>
      {children}
    </div>
  );
}
