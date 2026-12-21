import { redirect } from "next/navigation";

// Cửa vào quản trị cho bản có trang chủ chat thử công khai. Không có giao diện riêng:
// /inbox đã đòi đăng nhập mật khẩu (proxy đá sang /sign-in nếu chưa có phiên).
export default function Admin() {
  redirect("/inbox");
}
