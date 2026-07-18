import { redirect } from "next/navigation";
import { getCustomer } from "@/lib/auth";
import { LoginForm } from "@/components/AuthForms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: { next?: string } }) {
  if (await getCustomer()) redirect("/account");
  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <p className="eyebrow text-center">Welcome back</p>
      <h1 className="display mt-2 text-center text-4xl">Log in</h1>
      <div className="stitch my-8" />
      <LoginForm next={searchParams.next} />
    </div>
  );
}
