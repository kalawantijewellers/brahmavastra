import "server-only";
import { cookies } from "next/headers";
import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { db } from "./db";

const CUSTOMER_COOKIE = "bv_session";
const ADMIN_COOKIE = "bv_admin";
const SESSION_DAYS = 30;

export const ADMIN_ROLES = [
  "SUPER_ADMIN",
  "PRODUCT_MANAGER",
  "INVENTORY_MANAGER",
  "ORDER_MANAGER",
  "CUSTOMER_SUPPORT",
  "CONTENT_MANAGER",
  "MARKETING_MANAGER",
] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

/** What each role may access in the admin panel. SUPER_ADMIN may do everything. */
export const ROLE_PERMISSIONS: Record<AdminRole, string[]> = {
  SUPER_ADMIN: ["*"],
  PRODUCT_MANAGER: ["products", "categories", "sizecharts"],
  INVENTORY_MANAGER: ["inventory", "products:read"],
  ORDER_MANAGER: ["orders", "returns"],
  CUSTOMER_SUPPORT: ["orders:read", "customers", "reviews"],
  CONTENT_MANAGER: ["content", "banners"],
  MARKETING_MANAGER: ["coupons", "content"],
};

export function can(role: string, permission: string): boolean {
  const perms = ROLE_PERMISSIONS[role as AdminRole] ?? [];
  return perms.includes("*") || perms.includes(permission) || perms.includes(permission.split(":")[0]);
}

export async function hashPassword(plain: string) {
  return bcrypt.hash(plain, 12);
}
export async function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash);
}

async function createSession(kind: "customer" | "admin", id: string) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await db.session.create({
    data: {
      token,
      kind,
      expiresAt,
      customerId: kind === "customer" ? id : null,
      adminId: kind === "admin" ? id : null,
    },
  });
  cookies().set(kind === "customer" ? CUSTOMER_COOKIE : ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
    path: "/",
  });
}

export const loginCustomerSession = (id: string) => createSession("customer", id);
export const loginAdminSession = (id: string) => createSession("admin", id);

export async function getCustomer() {
  const token = cookies().get(CUSTOMER_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({ where: { token }, include: { customer: true } });
  if (!session || session.kind !== "customer" || session.expiresAt < new Date()) return null;
  if (!session.customer || session.customer.isBlocked) return null;
  return session.customer;
}

export async function getAdmin() {
  const token = cookies().get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({ where: { token }, include: { admin: true } });
  if (!session || session.kind !== "admin" || session.expiresAt < new Date()) return null;
  if (!session.admin || !session.admin.isActive) return null;
  return session.admin;
}

export async function logout(kind: "customer" | "admin") {
  const name = kind === "customer" ? CUSTOMER_COOKIE : ADMIN_COOKIE;
  const token = cookies().get(name)?.value;
  if (token) await db.session.deleteMany({ where: { token } });
  cookies().delete(name);
}

export async function audit(adminId: string | null, action: string, entity: string, entityId = "", detail = "") {
  await db.auditLog.create({ data: { adminId, action, entity, entityId, detail } });
}

/** Naive in-memory rate limiter for login attempts (per server instance). */
const attempts = new Map<string, { count: number; resetAt: number }>();
export function rateLimit(key: string, max = 8, windowMs = 10 * 60_000): boolean {
  const now = Date.now();
  const rec = attempts.get(key);
  if (!rec || rec.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  rec.count += 1;
  return rec.count <= max;
}

/** Page guard: redirects to admin login when unauthenticated (server components). */
export async function requireAdminPage() {
  const admin = await getAdmin();
  if (!admin) {
    const { redirect } = await import("next/navigation");
    redirect("/admin/login");
  }
  return admin!;
}
