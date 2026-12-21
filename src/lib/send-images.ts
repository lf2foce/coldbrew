/**
 * Backend ghim ảnh vào câu trả lời của trợ lý bằng một dòng đánh dấu:
 *
 *     [SENDIMAGES: https://…/a.jpg, https://…/b.jpg]
 *
 * Kênh Zalo/Facebook/Lark tách dòng đó ra và gửi ảnh thật; màn chat thử của app này
 * thì in nguyên dòng ra chữ. Hàm này đổi dòng đó sang `![](url)` — đúng cú pháp mà
 * `message-content.tsx` đã biết hiện thành ảnh — để người xem thấy ảnh thay vì URL.
 *
 * Chỉ nhận URL http(s). Mục nào không phải URL thì bỏ, không để lọt chữ lạ vào `src` của ảnh.
 */
const SENDIMAGES = /\[SENDIMAGES:\s*([^\]]*)\]/gi;

export function sendImagesSangMarkdown(raw: string): string {
  return raw.replace(SENDIMAGES, (_khop, ds: string) =>
    ds
      .split(",")
      .map((u) => u.trim())
      .filter((u) => /^https?:\/\/[^\s()]+$/.test(u))
      .map((u) => `![](${u})`)
      .join("\n"),
  );
}
