"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCustomer, hashPassword, loginCustomerSession, logout, rateLimit, verifyPassword } from "@/lib/auth";
import { notify } from "@/lib/notify";

export type ActionState = { error?: string; ok?: boolean };

const registerSchema = z.object({
  name: z.string().min(2, "Please enter your name"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.errors[0].message };
  const { name, email, phone, password } = parsed.data;

  const exists = await db.customer.findUnique({ where: { email } });
  if (exists) return { error: "An account with this email already exists. Try logging in." };

  const customer = await db.customer.create({
    data: { name, email, phone, passwordHash: await hashPassword(password) },
  });
  await loginCustomerSession(customer.id);
  await notify("welcome", email, { name });
  redirect("/account");
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").toLowerCase().trim();
  const password = String(formData.get("password") ?? "");
  if (!rateLimit(`login:${email}`)) return { error: "Too many attempts. Please wait 10 minutes." };

  const customer = await db.customer.findUnique({ where: { email } });
  if (!customer || !(await verifyPassword(password, customer.passwordHash)))
    return { error: "Incorrect email or password." };
  if (customer.isBlocked) return { error: "This account is unavailable. Contact support." };

  await loginCustomerSession(customer.id);
  redirect(String(formData.get("next") || "/account"));
}

export async function logoutAction() {
  await logout("customer");
  redirect("/");
}

const addressSchema = z.object({
  label: z.string().min(1),
  name: z.string().min(2),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid mobile number"),
  line1: z.string().min(3, "Enter your address"),
  line2: z.string().optional().default(""),
  city: z.string().min(2),
  state: z.string().min(2),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/, "Enter a valid pincode"),
});

export async function saveAddressAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const customer = await getCustomer();
  if (!customer) return { error: "Please log in first." };
  const parsed = addressSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.errors[0].message };
  const id = String(formData.get("id") || "");
  if (id) {
    await db.address.updateMany({ where: { id, customerId: customer.id }, data: parsed.data });
  } else {
    await db.address.create({ data: { ...parsed.data, customerId: customer.id } });
  }
  revalidatePath("/account");
  return { ok: true };
}

export async function deleteAddressAction(id: string) {
  const customer = await getCustomer();
  if (!customer) return;
  await db.address.deleteMany({ where: { id, customerId: customer.id } });
  revalidatePath("/account");
}

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const customer = await getCustomer();
  if (!customer) return { error: "Please log in first." };
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  if (name.length < 2) return { error: "Please enter your name." };
  await db.customer.update({ where: { id: customer.id }, data: { name, phone } });
  revalidatePath("/account");
  return { ok: true };
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const customer = await getCustomer();
  if (!customer) return { error: "Please log in first." };
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  if (next.length < 8) return { error: "New password must be at least 8 characters." };
  if (!(await verifyPassword(current, customer.passwordHash))) return { error: "Current password is incorrect." };
  await db.customer.update({ where: { id: customer.id }, data: { passwordHash: await hashPassword(next) } });
  return { ok: true };
}
