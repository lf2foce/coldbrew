/**
 * Chat thử CÔNG KHAI cho trang chủ (mặc định bật, tắt bằng NEXT_PUBLIC_PUBLIC_CHAT=0). Không cần đăng nhập, nên:
 *  - agent cố định theo build (NEXT_PUBLIC_AGENT_ID), KHÔNG nhận agent từ request;
 *  - thân gửi sang backend chỉ gồm `message` (≤500 ký tự) và `conversation_id` (UUID);
 *  - có giới hạn theo phút/IP, ngày/IP, ngày/trình duyệt và cả hệ thống (xem lib/gioi-han.ts);
 *  - khoá API (PHENAU_API_KEY) ở lại server, dùng đường /chat của dashboard như chat thử trong hộp thư
 *    (khách thật không thấy các phiên này).
 * Stream bằng node:http, cùng lý do với api/chat/[agentId]: fetch() của Node đệm phản hồi.
 */
import { NextRequest, NextResponse } from "next/server";
import http from "node:http";
import https from "node:https";
import { URL } from "node:url";

import { backendApiUrl } from "@/lib/backend";
import { makeLimiter } from "@/lib/gioi-han";
import { cungNguonGoc } from "@/lib/session";

const allow = makeLimiter();
const NGAY = 86_400_000;
const MAX_KY_TU = 500;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const THIET_BI = /^[A-Za-z0-9]{16,40}$/;

function text(msg: string, status: number) {
  return new NextResponse(msg, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

/** IP do proxy phía trước (Traefik) thêm vào cuối chuỗi; phần đầu có thể do client tự khai. */
function ipKhach(req: NextRequest): string {
  const xff = (req.headers.get("x-forwarded-for") || "").split(",").map((s) => s.trim()).filter(Boolean);
  return xff.length ? xff[xff.length - 1] : req.headers.get("x-real-ip") || "khong-ro";
}

export async function POST(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_PUBLIC_CHAT === "0") return text("Không có", 404);
  if (!cungNguonGoc(request)) return text("Nguồn gốc không hợp lệ", 403);

  const agentId = process.env.NEXT_PUBLIC_AGENT_ID || "";
  const credential = process.env.PHENAU_API_KEY || "";
  if (!agentId || !credential) return text("Trang chat thử chưa được cấu hình khóa kết nối.", 503);

  let thanDen: { message?: unknown; conversation_id?: unknown; device_id?: unknown };
  try {
    thanDen = await request.json();
  } catch {
    return text("Yêu cầu không hợp lệ", 400);
  }
  const message = typeof thanDen.message === "string" ? thanDen.message.trim() : "";
  const conv = typeof thanDen.conversation_id === "string" ? thanDen.conversation_id : "";
  const thietBi = typeof thanDen.device_id === "string" ? thanDen.device_id : "";
  if (!message || message.length > MAX_KY_TU) return text(`Tin nhắn cần từ 1 đến ${MAX_KY_TU} ký tự`, 400);
  if (conv && !UUID.test(conv)) return text("Yêu cầu không hợp lệ", 400);
  if (!THIET_BI.test(thietBi)) return text("Yêu cầu không hợp lệ", 400);

  const ip = ipKhach(request);
  const duoc =
    allow(`ip-phut:${ip}`, 12, 60_000) &&
    allow(`ip-ngay:${ip}`, 200, NGAY) &&
    allow(`may:${thietBi}`, 20, NGAY) &&
    allow("tat-ca", 2000, NGAY);
  if (!duoc) {
    return text("Bản chat thử giới hạn số tin mỗi ngày. Quý khách vui lòng quay lại sau.", 429);
  }

  const body = Buffer.from(JSON.stringify(conv ? { message, conversation_id: conv } : { message }));
  const url = new URL(backendApiUrl(`/v1/agents/${encodeURIComponent(agentId)}/chat`));

  return await new Promise<NextResponse>((resolve) => {
    const transport = url.protocol === "https:" ? https : http;
    const proxyReq = transport.request(
      url,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": String(body.byteLength),
          Accept: "text/event-stream",
          Authorization: `Bearer ${credential}`,
        },
      },
      (proxyRes) => {
        const status = proxyRes.statusCode ?? 500;
        if (status !== 200) {
          // Không trả thân lỗi của backend ra trình duyệt công khai.
          proxyRes.resume();
          console.error("public-chat: backend trả", status);
          resolve(text("Trợ lý đang bận, Quý khách vui lòng thử lại sau ít phút.", 502));
          return;
        }
        const stream = new ReadableStream({
          start(controller) {
            proxyRes.on("data", (chunk: Buffer) => controller.enqueue(chunk));
            proxyRes.on("end", () => controller.close());
            proxyRes.on("error", (err) => controller.error(err));
            proxyReq.on("error", (err) => controller.error(err));
          },
          cancel() {
            proxyReq.destroy();
          },
        });
        resolve(
          new NextResponse(stream, {
            status: 200,
            headers: {
              "Content-Type": "text/event-stream",
              "Cache-Control": "private, no-store, no-transform",
              Connection: "keep-alive",
              "X-Accel-Buffering": "no",
            },
          }),
        );
      },
    );
    proxyReq.on("error", (err) => {
      console.error("public-chat: không nối được backend", err.message);
      resolve(text("Trợ lý đang bận, Quý khách vui lòng thử lại sau ít phút.", 502));
    });
    proxyReq.write(body);
    proxyReq.end();
  });
}
