import type { Split } from "./db/schema";

/**
 * Split a yen amount by basis points. Floor each part, and give the remainder
 * to the first role (the producer), so the parts always add up to the amount.
 * Keep this the same as `split()` in contracts/src/TsuzukiLedger.sol.
 */
export function split(amountYen: number, splits: Split[]): { role: Split["role"]; yen: number }[] {
  if (splits.reduce((a, s) => a + s.bps, 0) !== 10_000) throw new Error("splits must total 10000 bps");
  const parts = splits.map((s) => ({ role: s.role, yen: Math.floor((amountYen * s.bps) / 10_000) }));
  parts[0].yen += amountYen - parts.reduce((a, p) => a + p.yen, 0);
  return parts;
}
