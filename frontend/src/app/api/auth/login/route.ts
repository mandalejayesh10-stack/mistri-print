import { NextRequest, NextResponse } from "next/server";
import { getStore, hashPassword } from "@/lib/server/store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const phone = String(body.phone || "").trim();
    const password = String(body.password || "");

    const store = getStore();
    const user = store.users.find((u) => u.phone === phone);
    if (!user || user.password_hash !== hashPassword(password)) {
      return NextResponse.json({ detail: "Invalid phone number or PIN" }, { status: 401 });
    }

    return NextResponse.json({
      id: user.id,
      name: user.name,
      phone: user.phone,
      workshop_name: user.workshop_name,
      city: user.city,
      preferred_language: user.preferred_language,
    });
  } catch {
    return NextResponse.json({ detail: "Invalid request payload" }, { status: 400 });
  }
}
