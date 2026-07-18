import { discountPct, inr } from "@/lib/money";

export function Price({ price, salePrice, size = "base" }: { price: number; salePrice?: number | null; size?: "sm" | "base" | "lg" }) {
  const pct = discountPct(price, salePrice);
  const cls = size === "lg" ? "text-2xl" : size === "sm" ? "text-sm" : "text-base";
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-2 ${cls}`}>
      <span className="font-semibold">{inr(salePrice && pct ? salePrice : price)}</span>
      {pct && (
        <>
          <span className="text-ink/40 line-through">{inr(price)}</span>
          <span className="text-xs font-semibold text-copper">{pct}% off</span>
        </>
      )}
    </span>
  );
}
