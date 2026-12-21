import { test } from "node:test";
import assert from "node:assert/strict";

process.env.NEXT_PUBLIC_CHAT_PANELS = "dkna";
const { CHAT_PANELS, goiYTiep } = await import("../chat-panels.ts");

test("brand dkna có nội dung các khối", () => {
  assert.ok(CHAT_PANELS);
  assert.equal(CHAT_PANELS.menu.length, 3);
  assert.ok(CHAT_PANELS.nhom.some((n) => n.cau.length));
  assert.ok(!("chuyenKhoa" in CHAT_PANELS));
  assert.ok(!("anh" in CHAT_PANELS));
});

test("gợi ý theo chủ đề câu hỏi, không quá 3, không trùng câu đã hỏi", () => {
  assert.ok(CHAT_PANELS);
  const g = goiYTiep(CHAT_PANELS, "Cho mình xem phòng VIP", "Dạ, có phòng VIP.", ["Cho mình xem phòng VIP"]);
  assert.ok(g.length > 0 && g.length <= 3);
  assert.ok(!g.includes("Cho mình xem phòng VIP"));
  assert.ok(g.includes("Cho mình xem phòng sinh gia đình"));
});

test("không khớp luật nào thì dùng bộ mặc định", () => {
  assert.ok(CHAT_PANELS);
  const g = goiYTiep(CHAT_PANELS, "alo", "Dạ chào Quý khách.", []);
  assert.deepEqual(g, CHAT_PANELS.macDinh);
});

test("đã hỏi hết thì không gợi lại câu cũ", () => {
  assert.ok(CHAT_PANELS);
  const g = goiYTiep(CHAT_PANELS, "alo", "x", CHAT_PANELS.macDinh);
  assert.ok(g.every((c) => !CHAT_PANELS!.macDinh.includes(c)) || g.length === 0);
});
