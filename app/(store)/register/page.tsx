import { redirect } from "next/navigation";
import { getCustomer } from "@/lib/auth";
import { RegisterForm } from "@/components/AuthForms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Create account" };

export default async function RegisterPage() {
  if (await getCustomer()) redirect("/account");
  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <p className="eyebrow text-center">Join the house</p>
      <h1 className="display mt-2 text-center text-4xl">Create account</h1>
      <div className="stitch my-8" />
      <RegisterForm />
    </div>
  );
}
