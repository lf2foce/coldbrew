import { test } from "node:test";
import assert from "node:assert/strict";

const { lamSach, taoPrompt, goiGemini } = await import("../goi-y-gemini.ts");

test("lamSach: giữ câu hợp lệ, bỏ trùng/dài/URL/số/cảm ơn, tối đa 3", () => {
  const r = lamSach([
    "Bệnh viện có khám thứ Bảy không?",
    "bệnh viện có khám thứ bảy không",
    "Xem tại https://a.vn",
    "Số 123 gọi được không?",
    "Cảm ơn nhé",
    "Đặt lịch khám thế nào?",
    "Có khám bảo hiểm y tế không?",
    "Câu thứ tư bị cắt",
  ]);
  assert.deepEqual(r, ["Bệnh viện có khám thứ Bảy không?", "Đặt lịch khám thế nào?", "Có khám bảo hiểm y tế không?"]);
});

test("lamSach: đầu vào lạ ra mảng rỗng", () => {
  assert.deepEqual(lamSach(null), []);
  assert.deepEqual(lamSach("x"), []);
});

test("taoPrompt: chỉ lấy 6 lượt gần nhất và đặt hội thoại làm dữ liệu", () => {
  const luot = Array.from({ length: 10 }, (_, i) => ({ from_me: i % 2 === 0, text: `tin ${i}` }));
  const p = taoPrompt(luot, "BV", "ĐỊNH HƯỚNG X");
  assert.ok(p.includes("ĐỊNH HƯỚNG X") && p.includes("tin 9") && !p.includes("tin 3"));
});

test("goiGemini: đọc JSON của model; lỗi mạng hay HTTP lỗi ra []", async () => {
  const ok = (async () =>
    new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ suggestions: ["Đặt lịch khám thế nào?"] }) }] } }] }))) as unknown as typeof fetch;
  assert.deepEqual(await goiGemini([{ from_me: true, text: "chào" }], { khoa: "k", tenAgent: "BV", dinhHuong: "x", fetchFn: ok }), ["Đặt lịch khám thế nào?"]);
  const loi = (async () => new Response("no", { status: 500 })) as unknown as typeof fetch;
  assert.deepEqual(await goiGemini([{ from_me: true, text: "chào" }], { khoa: "k", tenAgent: "BV", dinhHuong: "x", fetchFn: loi }), []);
  const rot = (async () => { throw new Error("mạng"); }) as unknown as typeof fetch;
  assert.deepEqual(await goiGemini([{ from_me: true, text: "chào" }], { khoa: "k", tenAgent: "BV", dinhHuong: "x", fetchFn: rot }), []);
  assert.deepEqual(await goiGemini([{ from_me: true, text: "chào" }], { khoa: "", tenAgent: "BV", dinhHuong: "x" }), []);
});
