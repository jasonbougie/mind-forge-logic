import { NextResponse } from "next/server";
import { getSignedInAccount } from "@/lib/auth/msal";

export async function GET() {
  try {
    const account = await getSignedInAccount();
    if (!account) return NextResponse.json({ signedIn: false });
    return NextResponse.json({
      signedIn: true,
      username: account.username,
      name: account.name ?? null,
    });
  } catch (e) {
    return NextResponse.json({ signedIn: false, error: (e as Error).message });
  }
}
