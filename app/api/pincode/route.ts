import { NextRequest, NextResponse } from "next/server";
import { checkPincode } from "@/lib/shop";

export async function GET(req: NextRequest) {
  const pin = req.nextUrl.searchParams.get("pin") ?? "";
  return NextResponse.json(checkPincode(pin));
}
