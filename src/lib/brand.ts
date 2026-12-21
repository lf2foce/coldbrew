/**
 * MỌI thứ theo-khách nằm ở ĐÂY và env — code còn lại không được nhắc tên khách
 * hay tên Phê Nâu. Onboard khách mới = đổi env trên Vercel, không sửa code.
 *
 * NEXT_PUBLIC_AGENT_ID: app chỉ HIỂN THỊ hộp thư của agent này. API phía sau là
 * tài khoản tenant thật (Clerk) nên trả được nhiều agent — việc thu hẹp là ở UI,
 * theo quyết định đã chốt 18/08/2026: "thấy tất cả, hiển thị một".
 */
export const BRAND = {
  // Tên hiện trên tab trình duyệt + màn đăng nhập. KHÔNG mặc định "Phê Nâu" —
  // để trống thì hiện chữ trung tính, tránh lộ thương hiệu khi quên set env.
  name: process.env.NEXT_PUBLIC_BRAND_NAME || "Hộp thư",
  // Màu nhấn (nút, viền focus).
  accent: process.env.NEXT_PUBLIC_BRAND_ACCENT || "#1F4470",
};

export const AGENT_ID = process.env.NEXT_PUBLIC_AGENT_ID || "";

/** SDK analytics public của Phê Nâu. Cho phép đổi CDN theo deployment nhưng
 * tuyệt đối không trỏ vào domain white-label của khách. */
export const PHIN_SDK_URL =
  process.env.NEXT_PUBLIC_PHIN_SDK_URL || "https://phenau.com/phin.js";

// Bật/tắt tính năng theo nhu cầu khách (mặc định 1 = BẬT, đặt 0 = TẮT)
/** Cho phép sale nhập số tiền khi chốt đơn (chuyển sang 'Đã xong') */
export const ENABLE_DEAL_REVENUE = process.env.NEXT_PUBLIC_ENABLE_DEAL_REVENUE !== "0";

/** Hiển thị tab Báo cáo doanh thu & hiệu quả (tờ A4 / insight report) trên thanh rail. Mặc định: 0 (TẮT), đặt 1 = BẬT hoặc khi chạy mock */
export const ENABLE_INSIGHT_REPORT =
  process.env.NEXT_PUBLIC_ENABLE_INSIGHT_REPORT === "1" ||
  process.env.NEXT_PUBLIC_MOCK === "1";

/** Hiển thị nguồn trích dẫn [1][2] và danh sách tài liệu tham chiếu ở đáy tin nhắn. Mặc định: 0 (TẮT, sạch chữ như Facebook/Zalo), đặt 1 = BẬT */
export const ENABLE_CITATIONS = process.env.NEXT_PUBLIC_ENABLE_CITATIONS === "1";

// TENANT_ID đã bỏ: workspace nay lấy TỪ API KEY ở phía server, client không khai
// nữa. Nhờ vậy cũng hết được cái bẫy cũ — dán nhầm id của DB dev lên production
// thì hộp thư trống trơn mà không báo lỗi gì.

/** Trang chủ là trang chat thử công khai giả lập khung chat Zalo (không đăng nhập); hộp thư và quản trị ở /admin.
 * Mặc định BẬT cho mọi brand. Đặt NEXT_PUBLIC_PUBLIC_CHAT=0 để tắt (trang gốc đá thẳng sang hộp thư). */
export const PUBLIC_CHAT = process.env.NEXT_PUBLIC_PUBLIC_CHAT !== "0";

/** Câu hỏi gợi ý trên trang chat thử, ngăn bằng dấu "|". Để trống = không hiện gợi ý. */
export const CHAT_SUGGESTIONS = (process.env.NEXT_PUBLIC_CHAT_SUGGESTIONS || "")
  .split("|")
  .map((x) => x.trim())
  .filter(Boolean);
