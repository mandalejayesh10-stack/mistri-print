import { NextResponse } from "next/server";
import { getStore, hashPin } from "@/lib/server/store";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const phone = String(body?.phone ?? "").trim();
    const password = String(body?.password ?? "");

    const store = getStore();
    const user = store.users.find(
      (u) => u.phone === phone && u.password_hash === hashPin(password)
    );

    if (!user) {
      return NextResponse.json(
        { detail: "Invalid phone number or PIN" },
        { status: 401 }
      );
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
    return NextResponse.json({ detail: "Invalid login request" }, { status: 400 });
  }
}
