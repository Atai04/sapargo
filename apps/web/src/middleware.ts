import { DEFAULT_LOCALE, isValidLocale, resolveLocale } from "@sapargo/i18n";
import { NextResponse, type NextRequest } from "next/server";

const BYPASS_PREFIXES = [
  "/admin",
  "/api",
  "/_next",
  "/favicon.ico",
  "/favicon.png",
  "/icon.png",
  "/apple-icon.png",
  "/images",
  "/audio",
  "/sitemap.xml",
  "/robots.txt",
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (BYPASS_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  const firstSegment = pathname.split("/")[1];
  if (isValidLocale(firstSegment)) {
    return NextResponse.next();
  }

  const acceptLang = request.headers.get("accept-language");
  const preferred = acceptLang?.split(",")[0];
  const locale = resolveLocale(preferred) ?? DEFAULT_LOCALE;

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
