import { redirect } from "next/navigation";

import { PUBLIC_CHAT } from "@/lib/brand";

import { TrangChatThu } from "./trang-chat-thu";

// Trang gốc không có nội dung riêng — khi tắt chat thử thì vào thẳng hộp thư (proxy đẩy sang /sign-in nếu
// chưa đăng nhập). Mặc định mọi brand: trang gốc là chat thử công khai giả lập Zalo (NEXT_PUBLIC_PUBLIC_CHAT=0 để tắt).
export default function Home() {
  if (!PUBLIC_CHAT) redirect("/inbox");
  return <TrangChatThu />;
}
