import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { BannerForm, SettingsForm } from "@/components/admin/AdminForms";
import { deleteBannerAction } from "@/app/actions/admin";

export const dynamic = "force-dynamic";

export default async function AdminContent() {
  await requireAdminPage();
  const [banners, settingRows] = await Promise.all([
    db.banner.findMany({ orderBy: { sortOrder: "asc" } }),
    db.setting.findMany({ where: { key: { in: ["announcement", "brandStory", "whatsapp", "supportEmail", "storeAddress", "freeShippingAbove", "shippingFee", "codMaxOrder"] } } }),
  ]);
  const settings = Object.fromEntries(settingRows.map(s => [s.key, s.value]));

  return (
    <div>
      <h1 className="font-display text-3xl">Content & settings</h1>

      <h2 className="mt-6 font-display text-xl">Hero banners</h2>
      <div className="mt-3 space-y-4">
        {banners.map(b => (
          <div key={b.id}>
            <BannerForm banner={b} />
            <form action={deleteBannerAction.bind(null, b.id)} className="mt-1 text-right">
              <button className="text-xs uppercase tracking-widest2 text-blood/80 hover:text-blood">Delete banner</button>
            </form>
          </div>
        ))}
      </div>
      <h3 className="mt-6 font-display text-lg">Add banner</h3>
      <div className="mt-2"><BannerForm /></div>

      <h2 className="mt-10 font-display text-xl">Store settings</h2>
      <div className="mt-3"><SettingsForm settings={settings} /></div>
    </div>
  );
}
