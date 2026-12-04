/** A same-site path only, so a `next` value can not send the user to another site (for example `/\evil.com`). */
export const isSafePath = (p: unknown): p is string =>
  typeof p === "string" && p.startsWith("/") && new URL(p, "http://x").origin === "http://x";
