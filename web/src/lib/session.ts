import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { localDev } from "./payments";

export type User = { id: string; email: string; name: string; emailVerified: boolean };

export async function getUser(): Promise<User | null> {
  const s = await auth.api.getSession({ headers: await headers() });
  return s ? { id: s.user.id, email: s.user.email, name: s.user.name, emailVerified: s.user.emailVerified } : null;
}

/** Send a signed-out user to the login page, and back to `next` after login. */
export async function requireUser(lang: string, next: string): Promise<User> {
  const u = await getUser();
  if (!u) redirect(`/${lang}/login?next=${encodeURIComponent(next)}`);
  return u;
}

// ponytail: admin = a verified email in ADMIN_EMAILS. Add roles when producers get their own studio tools.
// The dev email login does not verify an email, so an unverified admin is allowed only in local development
// (dev payments on: no Stripe key, not production, a localhost database).
export const isAdmin = (u: User | null) =>
  !!u &&
  (u.emailVerified || localDev) &&
  (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).includes(u.email.toLowerCase());
