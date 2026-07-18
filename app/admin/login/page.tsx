import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { AdminLoginForm } from "@/components/admin/AdminForms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin login" };

export default async function AdminLoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-6">
      <div className="w-full max-w-sm border border-ink/15 bg-white p-8">
        <p className="eyebrow text-center">BrahmaVastra</p>
        <h1 className="display mt-1 text-center text-2xl">Admin panel</h1>
        <div className="stitch my-6" />
        <AdminLoginForm />
        <p className="mt-6 text-center text-xs text-clay">Seeded login: admin@brahmavastra.in / Brahma@2026 — change it before going live.</p>
      </div>
    </div>
  );
}
