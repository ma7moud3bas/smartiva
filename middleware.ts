import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  if (token && ["admin", "platform_owner"].includes(token.role)) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = token ? "/" : "/login";
  url.search = token ? "" : "?callbackUrl=%2Fadmin";
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/admin/:path*"] };
