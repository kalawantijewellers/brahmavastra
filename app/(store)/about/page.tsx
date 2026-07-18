import Link from "next/link";
import { getSetting } from "@/lib/shop";
import { Reveal } from "@/components/Reveal";

export const dynamic = "force-dynamic";
export const metadata = { title: "Our story", description: "The story of BrahmaVastra — modern luxury with an Indian soul." };

export default async function AboutPage() {
  const story = await getSetting("brandStory");
  return (
    <>
      <section className="grain relative border-b border-ink/10 bg-ivory py-28 text-center text-ink">
        <p className="eyebrow">Since the first stitch</p>
        <h1 className="display mx-auto mt-3 max-w-3xl px-6 text-5xl md:text-6xl">Cloth, treated as sacred.</h1>
      </section>
      <div className="mx-auto max-w-3xl px-6 py-20">
        <Reveal>
          <p className="font-serifalt text-2xl italic leading-relaxed text-clay">{story}</p>
          <div className="stitch my-10" />
          <div className="space-y-6 text-[15px] leading-relaxed text-ink/85">
            <p>The name joins two Sanskrit words — <em>Brahma</em>, the creator, and <em>Vastra</em>, cloth. In our workshop that isn't poetry; it's a standard. A garment is created once, and it should be created properly.</p>
            <p>We work with Indian mills we know by name, favour natural fibres, and draft every block in-house. Fit is tested across real bodies, not mannequins. Buttons are corozo and horn. Stress points are bar-tacked. And every piece is pressed by hand before it leaves for you.</p>
            <p>We make fewer things and make them last. That is the whole philosophy.</p>
          </div>
          <Link href="/shop" className="btn-ink mt-10">Explore the wardrobe</Link>
        </Reveal>
      </div>
    </>
  );
}
