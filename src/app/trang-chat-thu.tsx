"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";

import { BRAND, CHAT_SUGGESTIONS } from "@/lib/brand";
import { tachAnh } from "@/lib/send-images";

/**
 * Trang chat thử CÔNG KHAI giả lập khung chat Zalo OA — trang chủ mọi brand (tắt bằng
 * NEXT_PUBLIC_PUBLIC_CHAT=0). Giao diện bám trang chat thử của dự án UN Women Zalo: tiêu đề xanh có dấu
 * tích cam, bong bóng có giờ, ảnh gửi thành TIN RIÊNG ngay trước phần chữ, thanh gợi ý ở đáy như menu OA.
 * Không đăng nhập. Mỗi lần tải trang là một cuộc trò chuyện mới; phiên hiện ở "Phiên thử" trong /admin.
 */

type Tin = { id: number; vai: "me" | "bot"; chu: string; anh: string[]; gio: string; loi?: boolean };

const MAX = 500;
const XANH = "#0a6cf5";
const gioPhut = () => new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

function maNgauNhien(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
}

function layMaThietBi(): string {
  try {
    const cu = window.localStorage.getItem("cb_thiet_bi");
    if (cu && /^[A-Za-z0-9]{16,40}$/.test(cu)) return cu;
    const moi = maNgauNhien();
    window.localStorage.setItem("cb_thiet_bi", moi);
    return moi;
  } catch {
    // Trình duyệt chặn localStorage: dùng mã tạm, giới hạn theo IP vẫn còn.
    return maNgauNhien();
  }
}

/* ── Markdown tối giản, dựng bằng React (không innerHTML): đậm, link https, tiêu đề, danh sách ── */
const INLINE = /(\*\*[^*\n]+?\*\*|https:\/\/[^\s<>")]+)/g;

function Dong({ chu }: { chu: string }) {
  const sach = chu.replace(/\*\*[^*\n]*$/, (s) => (s.indexOf("**", 2) < 0 ? s.slice(2) : s)); // ** mở dở lúc stream
  return (
    <>
      {sach.split(INLINE).map((p, i) => {
        if (p.startsWith("**") && p.endsWith("**") && p.length > 4) return <strong key={i}>{p.slice(2, -2)}</strong>;
        if (p.startsWith("https://")) {
          const u = p.replace(/[.,;:!?]+$/, "");
          return (
            <Fragment key={i}>
              <a href={u} target="_blank" rel="noopener noreferrer" style={{ color: XANH, textDecoration: "underline", textUnderlineOffset: 2, wordBreak: "break-all" }}>
                {u}
              </a>
              {p.slice(u.length)}
            </Fragment>
          );
        }
        return <Fragment key={i}>{p.replace(/\*\*/g, "")}</Fragment>;
      })}
    </>
  );
}

function Markdown({ chu }: { chu: string }) {
  const dong = chu.replace(/\r/g, "").split("\n");
  const khoi: React.ReactNode[] = [];
  let ds: { kieu: "ul" | "ol"; muc: string[] } | null = null;
  let doan: string[] = [];
  const dongDoan = () => {
    if (doan.length) khoi.push(<p key={`p${khoi.length}`} style={{ margin: "6px 0", whiteSpace: "pre-line" }}>{doan.map((d, i) => (<Fragment key={i}>{i > 0 && "\n"}<Dong chu={d} /></Fragment>))}</p>);
    doan = [];
  };
  const dongDs = () => {
    if (!ds) return;
    const Tag = ds.kieu;
    khoi.push(<Tag key={`l${khoi.length}`} style={{ margin: "6px 0", paddingLeft: 22, listStyle: ds.kieu === "ul" ? "disc" : "decimal" }}>{ds.muc.map((m, i) => (<li key={i} style={{ margin: "2px 0", paddingLeft: 2 }}><Dong chu={m} /></li>))}</Tag>);
    ds = null;
  };
  for (const d of dong) {
    let m: RegExpExecArray | null;
    if (!d.trim()) { dongDoan(); dongDs(); continue; }
    if ((m = /^\s{0,3}#{1,6}\s+(.*)$/.exec(d))) { dongDoan(); dongDs(); khoi.push(<div key={`h${khoi.length}`} style={{ fontWeight: 700, margin: "8px 0 4px" }}><Dong chu={m[1]} /></div>); continue; }
    if ((m = /^\s*[-*•]\s+(.*)$/.exec(d))) { dongDoan(); if (!ds || ds.kieu !== "ul") { dongDs(); ds = { kieu: "ul", muc: [] }; } ds.muc.push(m[1]); continue; }
    if ((m = /^\s*\d+[.)]\s+(.*)$/.exec(d))) { dongDoan(); if (!ds || ds.kieu !== "ol") { dongDs(); ds = { kieu: "ol", muc: [] }; } ds.muc.push(m[1]); continue; }
    dongDs();
    doan.push(d.trim());
  }
  dongDoan();
  dongDs();
  return <div>{khoi}</div>;
}

const ICON_CHAT = (r: number) => (
  <svg viewBox="0 0 24 24" width={r} height={r} fill="currentColor" aria-hidden>
    <path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
  </svg>
);

function AvatarBot({ kichThuoc }: { kichThuoc: number }) {
  return (
    <div style={{ width: kichThuoc, height: kichThuoc, borderRadius: "50%", background: "#fff", color: BRAND.accent, display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }} aria-hidden>
      {ICON_CHAT(Math.round(kichThuoc * 0.5))}
    </div>
  );
}

export function TrangChatThu() {
  const [tin, setTin] = useState<Tin[]>([]);
  const [nhap, setNhap] = useState("");
  const [ban, setBan] = useState(false);
  const [loi, setLoi] = useState("");
  const convId = useRef("");
  const thietBi = useRef("");
  const khung = useRef<HTMLElement>(null);
  const demId = useRef(1);

  useEffect(() => {
    thietBi.current = layMaThietBi();
  }, []);
  useEffect(() => {
    const k = khung.current;
    if (k) k.scrollTop = k.scrollHeight;
  }, [tin.length, ban]);

  const gui = useCallback(
    async (noiDung: string) => {
      const chu = noiDung.trim().slice(0, MAX);
      if (!chu || ban) return;
      setNhap("");
      setLoi("");
      setBan(true);
      const idMe = demId.current++;
      const idBot = demId.current++;
      setTin((p) => [...p, { id: idMe, vai: "me", chu, anh: [], gio: gioPhut() }, { id: idBot, vai: "bot", chu: "", anh: [], gio: "" }]);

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
          const t = (await res.text().catch(() => "")).slice(0, 300);
          throw new Error(t || "Không gửi được tin, Quý khách vui lòng thử lại.");
        }
        const reader = res.body.getReader();
        const giaiMa = new TextDecoder();
        let bo = "";
        let acc = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          bo += giaiMa.decode(value, { stream: true });
          const dong = bo.split("\n");
          bo = dong.pop() ?? "";
          for (const d of dong) {
            if (!d.startsWith("data: ")) continue;
            try {
              const ev = JSON.parse(d.slice(6)) as Record<string, unknown>;
              if (ev.type === "delta") {
                acc += String(ev.content ?? "");
                const { anh, chu: c } = tachAnh(acc);
                setTin((p) => p.map((m) => (m.id === idBot ? { ...m, chu: c, anh } : m)));
              } else if (ev.type === "conversation" && typeof ev.conversation_id === "string") {
                convId.current = ev.conversation_id;
              }
            } catch {
              /* dòng hỏng: bỏ qua, đừng làm đứt cả luồng */
            }
          }
        }
        if (!acc.trim()) throw new Error("Trợ lý chưa trả lời được, Quý khách vui lòng hỏi lại.");
        setTin((p) => p.map((m) => (m.id === idBot ? { ...m, gio: gioPhut() } : m)));
      } catch (e) {
        // Bỏ bong bóng rỗng, báo lỗi thành dòng đỏ ở giữa như bản UN Women.
        setTin((p) => p.filter((m) => m.id !== idBot));
        setLoi(e instanceof Error ? e.message : String(e));
      } finally {
        setBan(false);
      }
    },
    [ban],
  );

  const conLai = MAX - nhap.length;
  const gopY = CHAT_SUGGESTIONS.slice(0, 3);

  return (
    <div style={{ height: "100dvh", background: "#cfd8e3", display: "flex", justifyContent: "center", font: '17px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif', color: "#0f1a2a" }}>
      <style>{`@keyframes cb-bl{0%,60%,100%{opacity:.3;transform:translateY(0)}30%{opacity:1;transform:translateY(-3px)}}
.cb-dot{width:8px;height:8px;border-radius:50%;background:#8a98ab;display:inline-block;animation:cb-bl 1.2s infinite ease-in-out}
@media (prefers-reduced-motion:reduce){.cb-dot{animation:none;opacity:.7}}
.cb-menu button:active{background:#eaf2ff}.cb-menu button:disabled{color:#97a3b4}
.cb-ta:focus{outline:2px solid ${XANH};outline-offset:0;background:#fff}`}</style>
      <div style={{ width: "100%", maxWidth: 520, height: "100%", display: "flex", flexDirection: "column", background: "#e2e9f1", position: "relative", boxShadow: "0 0 40px rgba(15,26,42,.18)" }}>
        <header style={{ flex: "none", background: "linear-gradient(90deg,#0a6cf5,#12a4f7)", color: "#fff", display: "flex", alignItems: "center", gap: 12, padding: "calc(10px + env(safe-area-inset-top)) 12px 10px 14px" }}>
          <AvatarBot kichThuoc={46} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 18, lineHeight: 1.2, display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{BRAND.name}</span>
              <svg width="20" height="20" viewBox="0 0 20 20" aria-label="Tài khoản chính thức" style={{ flex: "none" }}>
                <circle cx="10" cy="10" r="10" fill="#ffa000" />
                <path d="m5.6 10.4 2.9 2.9 5.9-6.2" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div style={{ fontSize: 14, opacity: 0.92, whiteSpace: "nowrap" }}>Official Account</div>
          </div>
          <nav style={{ display: "flex", gap: 6, flex: "none" }} aria-label="Liên kết">
            <a href="/admin" style={{ color: "#fff", borderRadius: 999, padding: "6px 11px", fontSize: 14, fontWeight: 600, lineHeight: 1.2, background: "rgba(255,255,255,.18)", border: "1px solid rgba(255,255,255,.45)", whiteSpace: "nowrap", textDecoration: "none" }}>
              Quản trị
            </a>
          </nav>
        </header>

        <main ref={khung} role="log" aria-live="polite" aria-label={`Cuộc trò chuyện với ${BRAND.name}`} style={{ flex: 1, overflowY: "auto", padding: "12px 12px 6px", display: "flex", flexDirection: "column", gap: 10, WebkitOverflowScrolling: "touch" }}>
          <div style={{ alignSelf: "center", maxWidth: "92%", textAlign: "center", fontSize: 14, lineHeight: 1.4, color: "#3d4b5e", background: "rgba(255,255,255,.7)", borderRadius: 12, padding: "8px 12px" }}>
            Đây là bản chat thử trợ lý, mô phỏng khung chat Zalo. Thông tin chỉ để tham khảo. Mỗi trình duyệt chat tối đa 20 tin mỗi ngày.
          </div>

          {tin.map((m) =>
            m.vai === "me" ? (
              <div key={m.id} style={{ display: "flex", justifyContent: "flex-end" }}>
                <div style={{ maxWidth: "82%", background: "#d6e8ff", borderRadius: 16, borderBottomRightRadius: 6, padding: "10px 13px", overflowWrap: "anywhere", whiteSpace: "pre-wrap", boxShadow: "0 1px 1px rgba(15,26,42,.08)" }}>
                  {m.chu}
                  <span style={{ display: "block", fontSize: 12.5, color: "#6b7a8f", marginTop: 4 }}>{m.gio}</span>
                </div>
              </div>
            ) : (
              <Fragment key={m.id}>
                {/* Ảnh gửi thành tin riêng, ngay trước phần chữ, như Zalo OA. */}
                {m.anh.map((u) => (
                  <div key={u} style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                    <span style={{ width: 34, flex: "none" }} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={u} alt="Ảnh minh họa trợ lý gửi kèm" loading="lazy" style={{ display: "block", maxWidth: 240, width: "100%", borderRadius: 12, boxShadow: "0 1px 1px rgba(15,26,42,.1)", background: "#fff" }} />
                  </div>
                ))}
                <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                  <AvatarBot kichThuoc={34} />
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, maxWidth: "82%", minWidth: 0 }}>
                    <div style={{ background: "#fff", borderRadius: 16, borderBottomLeftRadius: 6, padding: "10px 13px", overflowWrap: "anywhere", boxShadow: "0 1px 1px rgba(15,26,42,.08)" }}>
                      {m.chu ? (
                        <Markdown chu={m.chu} />
                      ) : (
                        <span style={{ display: "inline-flex", gap: 5, padding: "4px 2px" }} aria-label="Đang soạn tin">
                          <i className="cb-dot" />
                          <i className="cb-dot" style={{ animationDelay: ".18s" }} />
                          <i className="cb-dot" style={{ animationDelay: ".36s" }} />
                        </span>
                      )}
                      {m.gio && <span style={{ display: "block", fontSize: 12.5, color: "#6b7a8f", marginTop: 4 }}>{m.gio}</span>}
                    </div>
                  </div>
                </div>
              </Fragment>
            ),
          )}

          {loi && (
            <div role="alert" style={{ alignSelf: "center", maxWidth: "92%", textAlign: "center", fontSize: 15, color: "#8a1c12", background: "#fde6e3", borderRadius: 12, padding: "8px 12px" }}>
              {loi}
            </div>
          )}
        </main>

        {gopY.length > 0 && (
          <div className="cb-menu" style={{ flex: "none", display: "flex", background: "#fff", borderTop: "1px solid #d5dde8" }} aria-label="Gợi ý câu hỏi">
            {gopY.map((g, i) => (
              <button key={g} type="button" disabled={ban} onClick={() => void gui(g)} style={{ flex: 1, font: "inherit", fontSize: 15, lineHeight: 1.25, color: "#0f1a2a", background: "#fff", border: 0, borderLeft: i === 0 ? 0 : "1px solid #e3e9f1", padding: "10px 6px", minHeight: 56, cursor: "pointer" }}>
                {g}
              </button>
            ))}
          </div>
        )}

        {conLai <= 100 && (
          <div aria-live="polite" style={{ fontSize: 12, color: conLai <= 20 ? "#b03a2e" : "#6b7a8f", textAlign: "right", padding: "0 16px 2px", background: "#fff" }}>
            Còn {conLai} ký tự
          </div>
        )}
        <form
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            void gui(nhap);
          }}
          style={{ flex: "none", display: "flex", alignItems: "flex-end", gap: 8, background: "#fff", padding: "8px 10px calc(8px + env(safe-area-inset-bottom))", borderTop: "1px solid #d5dde8" }}
        >
          <textarea
            className="cb-ta"
            value={nhap}
            onChange={(e) => setNhap(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void gui(nhap);
              }
            }}
            rows={1}
            maxLength={MAX}
            placeholder="Nhập tin nhắn"
            aria-label="Nhập tin nhắn"
            style={{ flex: 1, font: "inherit", fontSize: 17, border: "1px solid #cfd8e3", borderRadius: 20, padding: "9px 14px", resize: "none", maxHeight: 120, minHeight: 44, background: "#f5f8fc", color: "#0f1a2a" }}
          />
          <button type="submit" disabled={ban || !nhap.trim()} aria-label="Gửi" style={{ flex: "none", width: 46, height: 46, borderRadius: "50%", border: 0, background: ban || !nhap.trim() ? "#a9bddb" : XANH, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: ban || !nhap.trim() ? "default" : "pointer" }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="#fff" aria-hidden>
              <path d="M3.4 20.4 22 12 3.4 3.6 3.3 10l13 2-13 2z" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
}
