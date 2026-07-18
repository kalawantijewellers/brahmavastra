/** All money is stored as integer paise. */
export function inr(paise: number): string {
  return "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 });
}
export function discountPct(price: number, sale?: number | null): number | null {
  if (!sale || sale >= price) return null;
  return Math.round(((price - sale) / price) * 100);
}
export function effectivePrice(p: { price: number; salePrice?: number | null }): number {
  return p.salePrice && p.salePrice < p.price ? p.salePrice : p.price;
}
