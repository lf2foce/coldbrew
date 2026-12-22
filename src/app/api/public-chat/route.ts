/**
 * Chat thử CÔNG KHAI cho trang chủ. Đi qua kênh WEB CÔNG KHAI của backend (`/v1/public/agents/{id}/chat`):
 * hội thoại mang kênh `web_public`, nên ở trang quản trị nó tách khỏi chat thử nội bộ của nhân viên
 * (kênh `web`) và hiện thành chip riêng. Không cần khoá API — backend tự giới hạn tần suất.
 *
 *  - agent cố định theo build (NEXT_PUBLIC_AGENT_ID), KHÔNG nhận agent từ request;
 *  - thân gửi sang backend chỉ gồm `message` (≤500 ký tự); mạch hội thoại giữ bằng `session_id` do
 *    trình duyệt sinh mỗi lần tải trang;
 *  - gửi kèm IP khách (`x-vercel-forwarded-for`) để backend đếm theo TỪNG khách; nếu không thì mọi khách
 *    dùng chung IP của máy chủ Coldbrew và chung một xô giới hạn;
 *  - ở đây chỉ còn một trần chống bão rất rộng, không giới hạn số tin mỗi ngày.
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
const MAX_KY_TU = 500;
const PHIEN = /^[A-Za-z0-9_-]{8,64}$/;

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
  if (!agentId) return text("Trang chat thử chưa được cấu hình.", 503);

  let thanDen: { message?: unknown; session_id?: unknown };
  try {
    thanDen = await request.json();
  } catch {
    return text("Yêu cầu không hợp lệ", 400);
  }
  const message = typeof thanDen.message === "string" ? thanDen.message.trim() : "";
  const phien = typeof thanDen.session_id === "string" ? thanDen.session_id : "";
  if (!message || message.length > MAX_KY_TU) return text(`Tin nhắn cần từ 1 đến ${MAX_KY_TU} ký tự`, 400);
  if (!PHIEN.test(phien)) return text("Yêu cầu không hợp lệ", 400);

  const ip = ipKhach(request);
  // Chỉ chặn vòng lặp/bão: 60 tin mỗi phút mỗi IP. Không giới hạn theo ngày.
  if (!allow(`ip-phut:${ip}`, 60, 60_000)) {
    return text("Quý khách nhắn hơi nhanh, vui lòng chờ một chút rồi nhắn tiếp.", 429);
  }

  const body = Buffer.from(JSON.stringify({ message }));
  const url = new URL(backendApiUrl(`/v1/public/agents/${encodeURIComponent(agentId)}/chat`) + `?session_id=${encodeURIComponent(phien)}`);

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
          "x-vercel-forwarded-for": ip,
        },
      },
      (proxyRes) => {
        const status = proxyRes.statusCode ?? 500;
        if (status !== 200) {
          // Không trả thân lỗi của backend ra trình duyệt công khai.
          proxyRes.resume();
          console.error("public-chat: backend trả", status);
          resolve(
            status === 429
              ? text("Quý khách nhắn hơi nhanh, vui lòng chờ ít phút rồi nhắn tiếp.", 429)
              : text("Trợ lý đang bận, Quý khách vui lòng thử lại sau ít phút.", 502),
          );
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
