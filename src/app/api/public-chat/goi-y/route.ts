/**
 * Gợi ý câu hỏi tiếp cho trang chat thử công khai (xem lib/goi-y-gemini.ts). Public nên:
 *  - chỉ chạy khi brand có cấu hình khối chat (CHAT_PANELS) và server có GEMINI_API_KEY;
 *  - nhận tối đa 6 lượt, mỗi lượt ≤1000 ký tự; không nhận agent hay prompt từ request;
 *  - giới hạn theo phút/IP, ngày/IP, ngày/trình duyệt và cả hệ thống (ngang chat chính);
 *  - mọi lỗi đều trả { suggestions: [] } với mã 200 — trang tự rơi về gợi ý theo luật từ khoá.
 */
import { NextRequest, NextResponse } from "next/server";

import { CHAT_PANELS } from "@/lib/chat-panels";
import { makeLimiter } from "@/lib/gioi-han";
import { DINH_HUONG_MAC_DINH, goiGemini, MAX_LUOT, type Luot } from "@/lib/goi-y-gemini";
import { cungNguonGoc } from "@/lib/session";

const allow = makeLimiter();
const NGAY = 86_400_000;
const THIET_BI = /^[A-Za-z0-9]{16,40}$/;

const rong = () => NextResponse.json({ suggestions: [] });

export async function POST(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_PUBLIC_CHAT === "0" || !CHAT_PANELS) return rong();
  if (!cungNguonGoc(request)) return NextResponse.json({ suggestions: [] }, { status: 403 });
  const khoa = process.env.GEMINI_API_KEY || "";
  if (!khoa) return rong();

  let than: { turns?: unknown; device_id?: unknown };
  try {
    than = await request.json();
  } catch {
    return rong();
  }
  const thietBi = typeof than.device_id === "string" ? than.device_id : "";
  if (!THIET_BI.test(thietBi) || !Array.isArray(than.turns)) return rong();
  const luot: Luot[] = than.turns
    .slice(-MAX_LUOT)
    .filter((t): t is { from_me?: unknown; text: string } => !!t && typeof (t as { text?: unknown }).text === "string")
    .map((t) => ({ from_me: t.from_me === true, text: t.text.slice(0, 1000) }));

  const xff = (request.headers.get("x-forwarded-for") || "").split(",").map((s) => s.trim()).filter(Boolean);
  const ip = xff.length ? xff[xff.length - 1] : request.headers.get("x-real-ip") || "khong-ro";
  const duoc =
    allow(`ip-phut:${ip}`, 15, 60_000) && allow(`ip-ngay:${ip}`, 250, NGAY) && allow(`may:${thietBi}`, 25, NGAY) && allow("tat-ca", 2500, NGAY);
  if (!duoc) return rong();

  const suggestions = await goiGemini(luot, {
    khoa,
    tenAgent: CHAT_PANELS.tenAgent || "Trợ lý",
    dinhHuong: CHAT_PANELS.dinhHuong || DINH_HUONG_MAC_DINH,
    model: process.env.GEMINI_SUGGEST_MODEL || undefined,
  });
  return NextResponse.json({ suggestions });
}
