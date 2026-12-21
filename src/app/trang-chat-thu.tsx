"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { BRAND, CHAT_SUGGESTIONS } from "@/lib/brand";
import { tachAnh } from "@/lib/send-images";

/**
 * Trang chat thử CÔNG KHAI giả lập khung chat Zalo OA (trang chủ mọi brand, tắt bằng NEXT_PUBLIC_PUBLIC_CHAT=0).
 *
 * Mục đích: cho khách mở một đường link, chat thử với trợ lý như người bệnh sẽ làm trên
 * Zalo, không cần đăng nhập. Ảnh trong câu trả lời đi thành TIN RIÊNG như Zalo OA gửi ảnh.
 * Mỗi lần tải trang là một cuộc trò chuyện mới; các phiên này hiện ở "Phiên thử" trong /admin.
 */

type Tin = { id: number; vai: "me" | "bot" | "luu-y"; chu: string; anh: string[]; loi?: boolean };


const MAU_ME = "#d6e8ff";
const URL_TRONG_CHU = /(https?:\/\/[^\s)]+)/g;

function layMaThietBi(): string {
  try {
    const cu = window.localStorage.getItem("cb_thiet_bi");
    if (cu && /^[A-Za-z0-9]{16,40}$/.test(cu)) return cu;
    const moi = Array.from(crypto.getRandomValues(new Uint8Array(20)), (b) => (b % 36).toString(36)).join("");
    window.localStorage.setItem("cb_thiet_bi", moi);
    return moi;
  } catch {
    // Trình duyệt chặn localStorage: dùng mã tạm, giới hạn theo IP vẫn còn.
    return Array.from(crypto.getRandomValues(new Uint8Array(20)), (b) => (b % 36).toString(36)).join("");
  }
}

function ChuCoLink({ chu }: { chu: string }) {
  const phan = chu.split(URL_TRONG_CHU);
  return (
    <>
      {phan.map((p, i) =>
        i % 2 === 1 ? (
          <a key={i} href={p} target="_blank" rel="noopener noreferrer" style={{ color: "#0a6cf5", textDecoration: "underline", wordBreak: "break-all" }}>
            {p}
          </a>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

function ChamDangGo() {
  return (
    <span className="inline-flex gap-1 py-1" aria-label="Đang trả lời">
      {[0, 1, 2].map((i) => (
        <span key={i} className="h-2 w-2 animate-pulse rounded-full" style={{ background: "#9aa7b8", animationDelay: `${i * 160}ms` }} />
      ))}
    </span>
  );
}

export function TrangChatThu() {
  const [tin, setTin] = useState<Tin[]>([
    {
      id: 0,
      vai: "luu-y",
      chu: "Đây là bản chat thử trợ lý. Thông tin chỉ để tham khảo. Mỗi trình duyệt chat tối đa 20 tin mỗi ngày.",
      anh: [],
    },
  ]);
  const [nhap, setNhap] = useState("");
  const [ban, setBan] = useState(false);
  const convId = useRef<string>("");
  const thietBi = useRef<string>("");
  const cuoi = useRef<HTMLDivElement>(null);
  const dem = useRef(1);

  useEffect(() => {
    thietBi.current = layMaThietBi();
  }, []);
  useEffect(() => {
    cuoi.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [tin]);

  const gui = useCallback(
    async (noiDung: string) => {
      const chu = noiDung.trim();
      if (!chu || ban) return;
      setNhap("");
      setBan(true);
      const idMe = dem.current++;
      const idBot = dem.current++;
      setTin((p) => [...p, { id: idMe, vai: "me", chu, anh: [] }, { id: idBot, vai: "bot", chu: "", anh: [] }]);

      const capNhat = (acc: string) => {
        const { anh, chu: c } = tachAnh(acc);
        setTin((p) => p.map((m) => (m.id === idBot ? { ...m, chu: c, anh } : m)));
      };

      try {
        const res = await fetch("/api/public-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: chu,
            device_id: thietBi.current || layMaThietBi(),
            ...(convId.current ? { conversation_id: convId.current } : {}),
          }),
        });
        if (!res.ok || !res.body) {
          const loi = (await res.text().catch(() => "")).slice(0, 300);
          throw new Error(loi || "Không gửi được tin, Quý khách vui lòng thử lại.");
        }
        const reader = res.body.getReader();
        const giaiMa = new TextDecoder();
        let dem_ = "";
        let acc = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          dem_ += giaiMa.decode(value, { stream: true });
          const dong = dem_.split("\n");
          dem_ = dong.pop() ?? "";
          for (const d of dong) {
            if (!d.startsWith("data: ")) continue;
            try {
              const ev = JSON.parse(d.slice(6)) as Record<string, unknown>;
              if (ev.type === "delta") {
                acc += String(ev.content ?? "");
                capNhat(acc);
              } else if (ev.type === "conversation" && typeof ev.conversation_id === "string") {
                convId.current = ev.conversation_id;
              }
            } catch {
              /* dòng hỏng: bỏ qua, đừng làm đứt cả luồng */
            }
          }
        }
        if (!acc.trim()) throw new Error("Trợ lý chưa trả lời được, Quý khách vui lòng hỏi lại.");
      } catch (e) {
        const loi = e instanceof Error ? e.message : String(e);
        setTin((p) => p.map((m) => (m.id === idBot ? { ...m, chu: loi, anh: [], loi: true } : m)));
      } finally {
        setBan(false);
      }
    },
    [ban],
  );

  const chuaChat = tin.every((m) => m.vai === "luu-y");

  return (
    <div className="flex h-dvh justify-center" style={{ background: "#cfd8e3" }}>
      <div className="relative flex h-full w-full max-w-[520px] flex-col" style={{ background: "#e2e9f1", boxShadow: "0 0 40px rgba(15,26,42,.18)" }}>
        <header className="flex flex-none items-center gap-3 px-3.5 py-2.5 text-white" style={{ background: "linear-gradient(90deg,#0a6cf5,#12a4f7)" }}>
          <div className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-white " style={{ color: BRAND.accent }} aria-hidden>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden><path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/></svg>
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[17px] font-bold leading-tight">{BRAND.name}</div>
            <div className="text-[13px] opacity-90">Chat thử · Trợ lý ảo</div>
          </div>
          <a href="/admin" className="flex-none rounded-full px-3 py-1.5 text-[13px] font-semibold" style={{ background: "rgba(255,255,255,.18)", border: "1px solid rgba(255,255,255,.45)", color: "#fff" }}>
            Quản trị
          </a>
        </header>

        <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto px-3 pb-1.5 pt-3" role="log" aria-live="polite">
          {tin.map((m) => {
            if (m.vai === "luu-y") {
              return (
                <div key={m.id} className="self-center rounded-xl px-3 py-2 text-center text-[13.5px] leading-snug" style={{ background: "rgba(255,255,255,.7)", color: "#3d4b5e", maxWidth: "92%" }}>
                  {m.chu}
                </div>
              );
            }
            if (m.vai === "me") {
              return (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[82%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-[16.5px]" style={{ background: MAU_ME, borderBottomRightRadius: 6, boxShadow: "0 1px 1px rgba(15,26,42,.08)" }}>
                    {m.chu}
                  </div>
                </div>
              );
            }
            const dangCho = !m.chu && m.anh.length === 0 && !m.loi;
            return (
              <div key={m.id} className="flex items-start gap-2">
                <div className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full bg-white " style={{ color: BRAND.accent }} aria-hidden>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden><path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/></svg>
                </div>
                <div className="flex min-w-0 max-w-[82%] flex-col gap-1.5">
                  {m.anh.map((u) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={u} src={u} alt="Ảnh minh họa" loading="lazy" className="block w-full max-w-[260px] rounded-xl bg-white" style={{ boxShadow: "0 1px 1px rgba(15,26,42,.1)" }} />
                  ))}
                  {(m.chu || dangCho) && (
                    <div className="whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-[16.5px]" style={{ background: "#fff", borderBottomLeftRadius: 6, boxShadow: "0 1px 1px rgba(15,26,42,.08)", color: m.loi ? "#b42318" : "#0f1a2a" }}>
                      {dangCho ? <ChamDangGo /> : <ChuCoLink chu={m.chu} />}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {chuaChat && CHAT_SUGGESTIONS.length > 0 && (
            <div className="flex flex-col gap-2 pt-1">
              {CHAT_SUGGESTIONS.map((g) => (
                <button key={g} type="button" disabled={ban} onClick={() => void gui(g)} className="self-start rounded-full px-3.5 py-2 text-left text-[15px] font-medium" style={{ background: "#fff", color: "#0a6cf5", border: "1px solid #b9d3f5" }}>
                  {g}
                </button>
              ))}
            </div>
          )}
          <div ref={cuoi} />
        </div>

        <form
          className="flex flex-none items-end gap-2 border-t px-3 py-2.5"
          style={{ background: "#f4f7fb", borderColor: "#d3dce8" }}
          onSubmit={(e) => {
            e.preventDefault();
            void gui(nhap);
          }}
        >
          <textarea
            value={nhap}
            onChange={(e) => setNhap(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void gui(nhap);
              }
            }}
            rows={1}
            maxLength={500}
            placeholder="Nhập tin nhắn…"
            aria-label="Tin nhắn"
            className="max-h-28 min-h-[44px] flex-1 resize-none rounded-[22px] border px-4 py-2.5 text-[16.5px] outline-none"
            style={{ borderColor: "#c5d1e0", background: "#fff" }}
          />
          <button type="submit" disabled={ban || !nhap.trim()} className="h-[44px] flex-none rounded-full px-5 text-[15px] font-semibold text-white disabled:opacity-50" style={{ background: "#0a6cf5" }}>
            Gửi
          </button>
        </form>
      </div>
    </div>
  );
}
