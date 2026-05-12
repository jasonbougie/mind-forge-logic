import { NextResponse } from "next/server";
import { signOut } from "@/lib/auth/msal";

export async function POST() {
  try {
    await signOut();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}
