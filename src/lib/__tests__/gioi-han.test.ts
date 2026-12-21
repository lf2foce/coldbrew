import { test } from "node:test";
import assert from "node:assert/strict";

const { makeLimiter } = await import("../gioi-han.ts");

test("cho qua đủ max lượt rồi chặn", () => {
  const t = 1_000_000;
  const allow = makeLimiter(() => t);
  assert.equal(allow("a", 2, 60_000), true);
  assert.equal(allow("a", 2, 60_000), true);
  assert.equal(allow("a", 2, 60_000), false);
});

test("hết cửa sổ thì cho lại, khoá khác không ảnh hưởng nhau", () => {
  let t = 0;
  const allow = makeLimiter(() => t);
  assert.equal(allow("a", 1, 1000), true);
  assert.equal(allow("a", 1, 1000), false);
  assert.equal(allow("b", 1, 1000), true);
  t = 1001;
  assert.equal(allow("a", 1, 1000), true);
});
