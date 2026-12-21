import { NextRequest, NextResponse } from "next/server";

import { CHAT_PANELS } from "@/lib/chat-panels";
import { makeLimiter } from "@/lib/gioi-han";
import { backendApiUrl } from "@/lib/backend";
import { cungNguonGoc } from "@/lib/session";

const allow = makeLimiter();
const NGAY = 86_400_000;
const THIET_BI = /^[A-Za-z0-9]{16,40}$/;

const rong = () => NextResponse.json({ suggestions: [] });

export async function POST(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_PUBLIC_CHAT === "0" || !CHAT_PANELS) return rong();
  if (!cungNguonGoc(request)) return NextResponse.json({ suggestions: [] }, { status: 403 });
  const khoa = process.env.PHENAU_API_KEY;
  const agent_id = process.env.NEXT_PUBLIC_AGENT_ID;
  if (!khoa || !agent_id) return rong();

  let than: { turns?: unknown; device_id?: unknown };
  try {
    than = await request.json();
  } catch {
    return rong();
  }
  const thietBi = typeof than.device_id === "string" ? than.device_id : "";
  if (!THIET_BI.test(thietBi) || !Array.isArray(than.turns)) return rong();
  const luot = than.turns
    .slice(-6)
    .filter((t): t is { from_me?: unknown; text: string } => !!t && typeof (t as { text?: unknown }).text === "string")
    .map((t) => ({ from_me: t.from_me === true, text: t.text.slice(0, 1000) }));

  const xff = (request.headers.get("x-forwarded-for") || "").split(",").map((s) => s.trim()).filter(Boolean);
  const ip = xff.length ? xff[xff.length - 1] : request.headers.get("x-real-ip") || "khong-ro";
  const duoc =
    allow(`ip-phut:${ip}`, 15, 60_000) && allow(`ip-ngay:${ip}`, 250, NGAY) && allow(`may:${thietBi}`, 25, NGAY) && allow("tat-ca", 2500, NGAY);
  if (!duoc) return rong();

  if (!luot.length) return rong();
  try {
    const res = await fetch(backendApiUrl("/v1/chat/quick-suggestions"), {
      method: "POST",
      headers: { Authorization: `Bearer ${khoa}`, "Content-Type": "application/json" },
      body: JSON.stringify({ agent_id, turns: luot }),
      signal: AbortSignal.timeout(4500),
      cache: "no-store",
      redirect: "error",
    });
    if (!res.ok) return rong();
    const { suggestions } = await res.json();
    if (!Array.isArray(suggestions)) return rong();
    return NextResponse.json({ suggestions: suggestions.filter((s) => typeof s === "string" && s.trim()).slice(0, 3) });
  } catch {
    return rong();
  }
}
