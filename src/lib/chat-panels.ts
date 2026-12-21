/**
 * Nội dung các khối BÊN NGOÀI khung chat trên màn hình rộng (câu hỏi mẫu, ảnh, chuyên khoa) và
 * luật gợi ý câu hỏi tiếp sau mỗi câu trả lời (mô phỏng "gợi ý trả lời nhanh" của Zalo OA).
 *
 * Theo brand, chọn bằng NEXT_PUBLIC_CHAT_PANELS (hiện có: "dkna"). Brand không đặt biến thì không có
 * khối nào — màn hình rộng chỉ hiện khung chat ở giữa.
 *
 * Gợi ý tiếp ở đây là LUẬT THEO TỪ KHOÁ, không phải model: backend chỉ cấp gợi ý do model sinh cho
 * tài khoản đăng nhập, khoá API của app không gọi được. Luật chỉ đề xuất câu hỏi, không tự trả lời gì.
 */

export type NhomCauHoi = { ten: string; cau: string[] };
export type MucAnh = { nhan: string; url: string; hoi: string };
export type LuatTiep = { tu: string[]; goi: string[] };

export type ChatPanels = {
  /** Ba nút ở thanh menu đáy khung chat. */
  menu: string[];
  nhom: NhomCauHoi[];
  anh: MucAnh[];
  chuyenKhoa: { ten: string; hoi: string }[];
  tiep: LuatTiep[];
  macDinh: string[];
  /** Định hướng cho model sinh gợi ý (chat_suggestions): nên hỏi về gì, tránh gì. */
  dinhHuong?: string;
  tenAgent?: string;
  /** Logo làm ảnh đại diện trợ lý (tệp trong public/). Trống = biểu tượng chat chung. */
  logo?: string;
};

const ANH = "https://www.benhviennghean.com/cms-media/";

const DKNA: ChatPanels = {
  menu: ["Làm sao để đặt lịch khám?", "Giờ khám và bảo hiểm y tế?", "Cho mình xem phòng bệnh"],
  nhom: [
    {
      ten: "Đặt lịch & liên hệ",
      cau: ["Làm sao để đặt lịch khám?", "Số tổng đài của bệnh viện là gì?", "Tổng đài làm việc giờ nào?", "Địa chỉ bệnh viện ở đâu?"],
    },
    {
      ten: "Giờ khám & bảo hiểm y tế",
      cau: [
        "Bệnh viện có khám thứ Bảy không?",
        "Chủ nhật và ngày lễ có khám không?",
        "Khám bảo hiểm y tế có cần giấy chuyển tuyến không?",
        "Đi khám bảo hiểm cần mang giấy tờ gì?",
      ],
    },
    {
      ten: "Chuyên khoa & dịch vụ",
      cau: [
        "Bệnh viện có khám phụ sản và đỡ sinh không?",
        "Bệnh viện có khám nội tiết không?",
        "Khám nhi ở phòng nào?",
        "Có khám y học cổ truyền, phục hồi chức năng không?",
      ],
    },
    {
      ten: "Câu hỏi phổ biến",
      cau: ["Cấp cứu thì phải làm sao?", "Bệnh viện có nhận hiến máu không?", "Xem bảng giá khám ở đâu?"],
    },
  ],
  anh: [
    { nhan: "Phòng VIP", url: `${ANH}phong-vip.jpg`, hoi: "Cho mình xem phòng VIP" },
    { nhan: "Phòng 1 giường", url: `${ANH}phong-1-giuong.jpg`, hoi: "Cho mình xem phòng 1 giường" },
    { nhan: "Phòng 2 giường", url: `${ANH}phong-2-giuong.jpg`, hoi: "Cho mình xem phòng 2 giường" },
    { nhan: "Phòng 8 giường", url: `${ANH}phong-8-giuong.jpg`, hoi: "Cho mình xem phòng 8 giường" },
    { nhan: "Phòng sinh gia đình", url: `${ANH}phong-sinh.jpg`, hoi: "Cho mình xem phòng sinh gia đình" },
    { nhan: "Khu spa sau sinh", url: `${ANH}spa.jpg`, hoi: "Cho mình xem khu spa sau sinh" },
    { nhan: "Sảnh khám bệnh", url: `${ANH}kham-benh-cap-cuu-kbcc1.jpg`, hoi: "Cho mình xem sảnh khám bệnh" },
    { nhan: "Khu vui chơi trẻ em", url: `${ANH}kham-benh-cap-cuu-kbcc12.jpg`, hoi: "Cho mình xem khu vui chơi trẻ em" },
    { nhan: "Máy MRI", url: `${ANH}mri-siemens.jpg`, hoi: "Cho mình xem máy MRI" },
    { nhan: "Phòng mổ", url: `${ANH}phong-mo-khep-kin.jpg`, hoi: "Cho mình xem phòng mổ" },
  ],
  chuyenKhoa: [
    { ten: "Nội tổng hợp", hoi: "Bệnh viện có khám nội tổng quát không?" },
    { ten: "Nội tiết", hoi: "Bệnh viện có khám nội tiết không?" },
    { ten: "Tim mạch", hoi: "Bệnh viện có khám tim mạch không?" },
    { ten: "Hô hấp", hoi: "Bệnh viện có khám hô hấp không?" },
    { ten: "Cơ xương khớp", hoi: "Bệnh viện có khám cơ xương khớp không?" },
    { ten: "Chấn thương chỉnh hình", hoi: "Bệnh viện có khám chấn thương chỉnh hình không?" },
    { ten: "Ngoại tổng hợp", hoi: "Bệnh viện có khám ngoại tổng hợp không?" },
    { ten: "Phụ sản", hoi: "Bệnh viện có khám phụ sản và đỡ sinh không?" },
    { ten: "Nhi", hoi: "Khám nhi ở phòng nào?" },
    { ten: "Tai mũi họng", hoi: "Bệnh viện có khám tai mũi họng không?" },
    { ten: "Răng hàm mặt", hoi: "Bệnh viện có khám răng hàm mặt không?" },
    { ten: "Mắt", hoi: "Bệnh viện có khám mắt không?" },
    { ten: "Y học cổ truyền", hoi: "Có khám y học cổ truyền, phục hồi chức năng không?" },
  ],
  tiep: [
    { tu: ["đặt lịch", "đăng ký khám", "hẹn khám"], goi: ["Tổng đài làm việc giờ nào?", "Đi khám cần mang giấy tờ gì?", "Bệnh viện có khám thứ Bảy không?"] },
    { tu: ["tổng đài", "hotline", "số điện thoại"], goi: ["Làm sao để đặt lịch khám?", "Địa chỉ bệnh viện ở đâu?", "Cấp cứu thì phải làm sao?"] },
    { tu: ["bảo hiểm", "bhyt", "chuyển tuyến"], goi: ["Đi khám bảo hiểm cần mang giấy tờ gì?", "Bệnh viện có khám thứ Bảy không?", "Làm sao để đặt lịch khám?"] },
    { tu: ["thứ bảy", "chủ nhật", "giờ khám", "ngày lễ", "giờ làm"], goi: ["Khám bảo hiểm y tế có cần giấy chuyển tuyến không?", "Làm sao để đặt lịch khám?", "Cấp cứu thì phải làm sao?"] },
    { tu: ["phòng vip", "phòng 1 giường", "phòng 2 giường", "phòng 8 giường", "phòng bệnh", "lưu viện"], goi: ["Cho mình xem phòng sinh gia đình", "Cho mình xem phòng 8 giường", "Giá phòng xem ở đâu?"] },
    { tu: ["sinh", "thai", "phụ sản", "spa"], goi: ["Cho mình xem phòng sinh gia đình", "Cho mình xem khu spa sau sinh", "Làm sao để đặt lịch khám?"] },
    { tu: ["nhi", "trẻ em", "bé"], goi: ["Cho mình xem khu vui chơi trẻ em", "Bệnh viện có khám thứ Bảy không?", "Làm sao để đặt lịch khám?"] },
    { tu: ["mri", "ct", "x-quang", "nội soi", "siêu âm", "xét nghiệm", "thiết bị", "máy"], goi: ["Cho mình xem máy MRI", "Cho mình xem phòng mổ", "Xem bảng giá khám ở đâu?"] },
    { tu: ["giá", "chi phí", "bảng giá"], goi: ["Làm sao để đặt lịch khám?", "Khám bảo hiểm y tế có cần giấy chuyển tuyến không?", "Số tổng đài của bệnh viện là gì?"] },
    { tu: ["cấp cứu"], goi: ["Địa chỉ bệnh viện ở đâu?", "Số tổng đài của bệnh viện là gì?", "Bệnh viện có khám thứ Bảy không?"] },
    { tu: ["khoa", "chuyên khoa", "khám nội", "tai mũi họng", "răng", "mắt", "cơ xương khớp", "tim mạch", "hô hấp"], goi: ["Làm sao để đặt lịch khám?", "Bệnh viện có khám thứ Bảy không?", "Khám bảo hiểm y tế có cần giấy chuyển tuyến không?"] },
  ],
  macDinh: ["Làm sao để đặt lịch khám?", "Bệnh viện có khám thứ Bảy không?", "Khám bảo hiểm y tế có cần giấy chuyển tuyến không?"],
  tenAgent: "Trợ lý chăm sóc khách hàng của Bệnh viện Hữu nghị Đa khoa Nghệ An - Giai đoạn 2",
  logo: "/dkna-logo.png",
  dinhHuong: `Trợ lý chăm sóc khách hàng của bệnh viện, chỉ trả lời thông tin chung.
Gợi ý câu hỏi về: giờ khám, khám bảo hiểm y tế, giấy tờ cần mang, đặt lịch khám, tổng đài, chuyên khoa và phòng khám, phòng bệnh, thai sản, trang thiết bị.
Có thể gợi ý "Cho mình xem ..." để xem ảnh phòng bệnh, khu khám, thiết bị.
Không gợi ý câu hỏi về giá cụ thể, chẩn đoán, thuốc, kết quả xét nghiệm hay so sánh với bệnh viện khác.
Mỗi câu khai thác một ý khác nhau, chưa được giải đáp trong hội thoại. Không dùng câu xã giao hay cảm ơn.`,
};

const TAT_CA: Record<string, ChatPanels> = { dkna: DKNA };

export const CHAT_PANELS: ChatPanels | null = TAT_CA[process.env.NEXT_PUBLIC_CHAT_PANELS || ""] ?? null;

const bo = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFC")
    .replace(/\s+/g, " ");

/**
 * Gợi ý tối đa 3 câu hỏi tiếp, không trùng câu khách đã hỏi. Ưu tiên luật khớp với CÂU KHÁCH VỪA HỎI;
 * không khớp thì xét tiếp câu trả lời của trợ lý; vẫn không khớp thì dùng bộ mặc định.
 */
export function goiYTiep(panels: ChatPanels, khachHoi: string, traLoi: string, daHoi: string[]): string[] {
  const hoi = bo(khachHoi);
  const tra = bo(traLoi);
  const da = new Set(daHoi.map(bo));
  const chon: string[] = [];
  const them = (ds: string[]) => {
    for (const c of ds) if (chon.length < 3 && !da.has(bo(c)) && !chon.includes(c)) chon.push(c);
  };
  for (const nguon of [hoi, tra]) {
    for (const luat of panels.tiep) {
      if (luat.tu.some((t) => nguon.includes(t))) them(luat.goi);
      if (chon.length >= 3) return chon;
    }
    if (chon.length) break;
  }
  them(panels.macDinh);
  return chon;
}
