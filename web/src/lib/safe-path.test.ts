import assert from "node:assert/strict";
import { test } from "node:test";
import { isSafePath } from "./safe-path";

test("only same-site paths are safe", () => {
  for (const p of ["/ja", "/ja/s/x?tier=1", "/en/admin#top"]) assert.equal(isSafePath(p), true, p);
  for (const p of ["//evil.com", "/\\evil.com", "/\t/evil.com", "https://evil.com", "evil.com", "", undefined, ["/ja"]]) {
    assert.equal(isSafePath(p), false, String(p));
  }
});
