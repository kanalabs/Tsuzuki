import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LANG, isLang } from "@/lib/i18n";

/** Send each page request without a language prefix to /ja or /en. */
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (isLang(pathname.split("/")[1] ?? "")) return;
  const lang = /^en\b/i.test(req.headers.get("accept-language") ?? "") ? "en" : DEFAULT_LANG;
  return NextResponse.redirect(new URL(`/${lang}${pathname === "/" ? "" : pathname}${search}`, req.url));
}

export const config = {
  // Skip API routes, Next.js internals, and files with an extension.
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
