import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  let email = "";
  const ct = req.headers.get("content-type") ?? "";
  if (ct.includes("application/json")) email = (await req.json())?.email ?? "";
  else email = String((await req.formData()).get("email") ?? "");
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "Enter a valid email." }, { status: 400 });
  }
  // Stored in Setting as a simple list; swap for your email marketing tool later.
  const key = `newsletter:${email.toLowerCase()}`;
  await db.setting.upsert({ where: { key }, update: {}, create: { key, value: new Date().toISOString() } });
  return NextResponse.redirect(new URL("/?subscribed=1", req.url), 303);
}
