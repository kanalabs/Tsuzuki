import { notFound } from "next/navigation";

// The root layout is [lang]/layout.tsx, so [lang]/not-found.tsx catches only notFound() calls.
// This page sends each unmatched URL under /ja or /en to that not-found page.
// Each URL here is a 404, so there is no navigation to validate. This stops a false error in development.
export const instant = false;

export default function CatchAll() {
  notFound();
}
