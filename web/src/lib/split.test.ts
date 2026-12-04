import assert from "node:assert/strict";
import { test } from "node:test";
import type { Split } from "./db/schema";
import { split } from "./split";

const splits: Split[] = [
  { role: "producer", bps: 5000 },
  { role: "writer", bps: 1500 },
  { role: "cast", bps: 2500 },
  { role: "platform", bps: 1000 },
];

test("parts add up to the amount", () => {
  for (const amount of [0, 1, 97, 980, 1_842_300, 99_999_999]) {
    assert.equal(split(amount, splits).reduce((a, p) => a + p.yen, 0), amount);
  }
});

test("matches the contract (TsuzukiLedger.t.sol test_splitMatchesWebImplementation)", () => {
  assert.deepEqual(split(97, splits).map((p) => p.yen), [50, 14, 24, 9]);
});

test("rejects splits that do not total 100%", () => {
  assert.throws(() => split(97, [{ role: "producer", bps: 9000 }]));
});
