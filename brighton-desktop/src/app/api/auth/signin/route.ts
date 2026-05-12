import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { buildAuthUrl } from "@/lib/auth/msal";

export async function GET() {
  try {
    const state = randomUUID();
    const url = await buildAuthUrl(state);
    return NextResponse.redirect(url);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
