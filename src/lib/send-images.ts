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

const LA_URL = /^https?:\/\/[^\s()]+$/;

/**
 * Tách ảnh ra khỏi câu trả lời để trang chat thử gửi ảnh thành TIN RIÊNG như Zalo OA.
 * Marker còn dở (`[SENDIMAGES: https://…` chưa có `]`, lúc đang stream) bị giấu đi, khỏi hiện URL cụt.
 */
export function tachAnh(raw: string): { anh: string[]; chu: string } {
  const anh: string[] = [];
  const chu = raw
    .replace(SENDIMAGES, (_khop, ds: string) => {
      for (const u of ds.split(",").map((x) => x.trim())) if (LA_URL.test(u)) anh.push(u);
      return "";
    })
    .replace(/\[SENDIMAGES:[^\]]*$/i, "")
    .trim();
  return { anh, chu };
}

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
