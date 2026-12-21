import { test } from "node:test";
import assert from "node:assert/strict";

const { sendImagesSangMarkdown } = await import("../send-images.ts");

test("đổi marker nhiều ảnh thành markdown, mỗi ảnh một dòng", () => {
  const raw =
    "[SENDIMAGES: https://www.benhviennghean.com/cms-media/phong-vip.jpg, https://www.benhviennghean.com/cms-media/phong-sinh.jpg]\n\nDạ, Bệnh viện có phòng VIP.";
  assert.equal(
    sendImagesSangMarkdown(raw),
    "![](https://www.benhviennghean.com/cms-media/phong-vip.jpg)\n![](https://www.benhviennghean.com/cms-media/phong-sinh.jpg)\n\nDạ, Bệnh viện có phòng VIP.",
  );
});

test("bỏ mục không phải URL http(s)", () => {
  assert.equal(sendImagesSangMarkdown("[SENDIMAGES: javascript:alert(1), https://a.vn/x.jpg]"), "![](https://a.vn/x.jpg)");
});

test("tin không có marker giữ nguyên", () => {
  const raw = "Dạ, Bệnh viện khám thứ Hai đến thứ Sáu. [1]";
  assert.equal(sendImagesSangMarkdown(raw), raw);
});

test("không phân biệt hoa thường, bỏ marker rỗng", () => {
  assert.equal(sendImagesSangMarkdown("[sendimages: ]\nChào"), "\nChào");
});

const { tachAnh } = await import("../send-images.ts");

test("tachAnh: lấy ảnh ra, chữ còn lại sạch marker", () => {
  const r = tachAnh("[SENDIMAGES: https://a.vn/1.jpg, https://a.vn/2.jpg]\n\nDạ, có ạ.");
  assert.deepEqual(r.anh, ["https://a.vn/1.jpg", "https://a.vn/2.jpg"]);
  assert.equal(r.chu, "Dạ, có ạ.");
});

test("tachAnh: giấu marker còn dở lúc đang stream", () => {
  const r = tachAnh("[SENDIMAGES: https://a.vn/1.jp");
  assert.deepEqual(r.anh, []);
  assert.equal(r.chu, "");
});

test("tachAnh: bỏ URL không phải http(s)", () => {
  assert.deepEqual(tachAnh("[SENDIMAGES: javascript:alert(1)]x").anh, []);
});
