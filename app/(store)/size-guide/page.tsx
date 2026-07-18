import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Size guide", description: "Garment measurements in centimetres for all BrahmaVastra clothing." };

export default async function SizeGuidePage() {
  const charts = await db.sizeChart.findMany({
    include: { fields: { orderBy: { sortOrder: "asc" }, include: { values: true } } },
  });
  return (
    <div className="mx-auto max-w-5xl px-6 py-16 lg:px-8">
      <p className="eyebrow">Measure twice</p>
      <h1 className="display mt-2 text-4xl md:text-5xl">Size guide</h1>
      <p className="mt-3 max-w-2xl font-serifalt text-lg italic text-clay">
        All figures are garment measurements in centimetres, taken flat. Compare against a garment you love, not your body.
      </p>
      {charts.map(chart => {
        const sizes = [...new Set(chart.fields.flatMap(f => f.values.map(v => v.size)))];
        return (
          <section key={chart.id} className="mt-12">
            <h2 className="font-display text-2xl">{chart.name}</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] border border-ink/10 text-sm">
                <thead className="bg-sand">
                  <tr>
                    <th className="admin-th">Measurement</th>
                    {sizes.map(s => <th key={s} className="admin-th text-center">{s}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10 bg-white/50">
                  {chart.fields.map(f => (
                    <tr key={f.id}>
                      <td className="admin-td font-medium">{f.name} ({f.unit})</td>
                      {sizes.map(s => <td key={s} className="admin-td text-center">{f.values.find(v => v.size === s)?.value ?? "—"}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
      <div className="mt-12 border border-ink/10 bg-white/50 p-6 text-sm leading-relaxed text-ink/80">
        <p className="eyebrow mb-2">How to measure</p>
        <p><strong>Chest:</strong> button the garment, lay flat, measure underarm to underarm and double it. <strong>Waist (bottoms):</strong> measure across the waistband and double it. <strong>Inseam:</strong> crotch seam to hem along the inner leg. Between sizes? Take the larger for relaxed fits, the smaller for tailored.</p>
      </div>
    </div>
  );
}
