import { NextRequest, NextResponse } from "next/server";
import { getStore, hashPassword } from "@/lib/server/store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").trim();
    const workshop_name = String(body.workshop_name || "Local Repair Workshop").trim();
    const city = String(body.city || "Pune").trim();
    const preferred_language = String(body.preferred_language || "en").trim();
    const password = String(body.password || "");

    if (name.length < 2) {
      return NextResponse.json({ detail: "Name must be at least 2 characters" }, { status: 400 });
    }
    if (phone.length < 8) {
      return NextResponse.json({ detail: "Phone number must be at least 8 digits" }, { status: 400 });
    }
    if (password.length < 4) {
      return NextResponse.json({ detail: "PIN must be at least 4 characters" }, { status: 400 });
    }

    const store = getStore();
    if (store.users.some((u) => u.phone === phone)) {
      return NextResponse.json({ detail: "Phone number already registered" }, { status: 400 });
    }

    const user = {
      id: store.nextIds.user++,
      name,
      phone,
      workshop_name,
      city,
      preferred_language,
      password_hash: hashPassword(password),
    };
    store.users.push(user);

    return NextResponse.json({
      id: user.id,
      name: user.name,
      phone: user.phone,
      workshop_name: user.workshop_name,
      city: user.city,
      preferred_language: user.preferred_language,
    });
  } catch {
    return NextResponse.json({ detail: "Invalid registration payload" }, { status: 400 });
  }
}
