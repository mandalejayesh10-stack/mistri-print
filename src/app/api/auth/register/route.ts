import { NextResponse } from "next/server";
import { getStore, hashPin } from "@/lib/server/store";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const phone = String(body?.phone ?? "").trim();
    const password = String(body?.password ?? "");

    if (!phone || !password) {
      return NextResponse.json(
        { detail: "Phone number and PIN are required" },
        { status: 400 }
      );
    }

    const store = getStore();
    const existing = store.users.find((u) => u.phone === phone);
    if (existing) {
      return NextResponse.json(
        { detail: "Phone number already registered" },
        { status: 400 }
      );
    }

    const user = {
      id: store.nextId.user++,
      name: String(body?.name || "Local Mistri").trim(),
      phone,
      workshop_name: String(body?.workshop_name || "Local Repair Workshop").trim(),
      city: String(body?.city || "Pune").trim(),
      preferred_language: String(body?.preferred_language || "en"),
      password_hash: hashPin(password),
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
    return NextResponse.json({ detail: "Invalid registration request" }, { status: 400 });
  }
}
