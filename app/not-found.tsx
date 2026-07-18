import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-32 text-center">
      <p className="eyebrow">404</p>
      <h1 className="display mt-3 text-5xl">This thread leads nowhere.</h1>
      <p className="mt-4 font-serifalt text-xl italic text-clay">The page you're after has been unpicked or never existed.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/" className="btn-ink">Back home</Link>
        <Link href="/shop" className="btn-ghost">Browse the shop</Link>
      </div>
    </div>
  );
}
