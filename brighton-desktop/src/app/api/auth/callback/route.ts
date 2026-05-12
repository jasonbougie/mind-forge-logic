import { NextResponse, type NextRequest } from "next/server";
import { exchangeCodeForToken } from "@/lib/auth/msal";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const errorParam = req.nextUrl.searchParams.get("error_description");
  if (errorParam) return NextResponse.redirect(new URL(`/?error=${encodeURIComponent(errorParam)}`, req.url));
  if (!code || !state) return NextResponse.redirect(new URL("/?error=missing_code", req.url));
  try {
    await exchangeCodeForToken(code, state);
    return NextResponse.redirect(new URL("/", req.url));
  } catch (e) {
    return NextResponse.redirect(new URL(`/?error=${encodeURIComponent((e as Error).message)}`, req.url));
  }
}
