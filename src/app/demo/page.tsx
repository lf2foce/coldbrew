import { notFound } from "next/navigation";
import { CHAT_PANELS } from "@/lib/chat-panels";
import { PUBLIC_CHAT } from "@/lib/brand";
import { DemoPlayer } from "./player";

export const metadata = {
  title: `Từ tin nhắn đến lịch khám | ${CHAT_PANELS?.tenDayDu ?? ""}`,
  description: "Xem khách đặt lịch khám và nhân viên tìm lại phiếu trong trang quản trị.",
  robots: { index: false, follow: false },
};

export default function Demo() {
  if (!PUBLIC_CHAT || process.env.NEXT_PUBLIC_CHAT_PANELS !== "dkna") notFound();
  return (
    <main className="min-h-dvh bg-gradient-to-b from-sky-50 to-white px-4 py-5 text-slate-900 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3 text-sm font-semibold sm:text-base">
            <img src="/dkna-logo.png" width="44" height="44" alt="" />
            <span>{CHAT_PANELS?.tenDayDu}</span>
          </div>
          <a href="/" className="shrink-0 text-sm font-semibold text-blue-700 hover:underline">Chat thử →</a>
        </header>
        <h1 className="mt-6 text-2xl font-bold tracking-tight sm:text-3xl">Từ tin nhắn đến lịch khám</h1>
        <p className="mb-5 mt-1 text-sm text-slate-600">1 phút 07 giây · Hai tình huống minh họa với dữ liệu mẫu</p>
        <DemoPlayer />
      </div>
    </main>
  );
}
