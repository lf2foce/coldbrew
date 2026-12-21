"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";

import { BRAND, CHAT_SUGGESTIONS } from "@/lib/brand";
import { CHAT_PANELS, goiYTiep } from "@/lib/chat-panels";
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
  const logo = CHAT_PANELS?.logo;
  return (
    <div style={{ width: kichThuoc, height: kichThuoc, borderRadius: "50%", background: "#fff", color: BRAND.accent, display: "flex", alignItems: "center", justifyContent: "center", flex: "none", overflow: "hidden" }} aria-hidden>
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" style={{ width: "66%", height: "66%", objectFit: "contain" }} />
      ) : (
        ICON_CHAT(Math.round(kichThuoc * 0.5))
      )}
    </div>
  );
}

export function TrangChatThu() {
  const [tin, setTin] = useState<Tin[]>([]);
  const [nhap, setNhap] = useState("");
  const [ban, setBan] = useState(false);
  const [loi, setLoi] = useState("");
  const [goiY, setGoiY] = useState<string[]>([]);
  const lichSu = useRef<{ from_me: boolean; text: string }[]>([]);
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

  // Gợi ý câu hỏi tiếp như Zalo OA: ưu tiên model (route goi-y), lỗi thì rơi về luật từ khoá của brand.
  const layGoiY = useCallback(async (hoi: string, tra: string) => {
    if (!CHAT_PANELS) return;
    let g: string[] = [];
    try {
      const res = await fetch("/api/public-chat/goi-y", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ turns: lichSu.current.slice(-6), device_id: thietBi.current || layMaThietBi() }),
      });
      if (res.ok) g = ((await res.json()) as { suggestions?: string[] }).suggestions ?? [];
    } catch {
      /* mạng lỗi: dùng luật từ khoá */
    }
    if (!g.length) {
      const daHoi = lichSu.current.filter((t) => t.from_me).map((t) => t.text);
      g = goiYTiep(CHAT_PANELS, hoi, tra, daHoi);
    }
    setGoiY(g.slice(0, 3));
  }, []);

  const gui = useCallback(
    async (noiDung: string) => {
      const chu = noiDung.trim().slice(0, MAX);
      if (!chu || ban) return;
      setNhap("");
      setLoi("");
      setGoiY([]);
      lichSu.current.push({ from_me: true, text: chu });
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
        lichSu.current.push({ from_me: false, text: tachAnh(acc).chu });
        void layGoiY(chu, tachAnh(acc).chu);
      } catch (e) {
        // Bỏ bong bóng rỗng, báo lỗi thành dòng đỏ ở giữa như bản UN Women.
        setTin((p) => p.filter((m) => m.id !== idBot));
        setLoi(e instanceof Error ? e.message : String(e));
      } finally {
        setBan(false);
      }
    },
    [ban, layGoiY],
  );

  const conLai = MAX - nhap.length;
  const gopY = (CHAT_PANELS?.menu ?? CHAT_SUGGESTIONS).slice(0, 3);
  const idBotCuoi = [...tin].reverse().find((m) => m.vai === "bot")?.id;

  return (
    <div className={CHAT_PANELS ? "cb-co-khoi" : undefined} style={{ height: "100dvh", background: "#cfd8e3", display: "flex", justifyContent: "center", font: '17px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif', color: "#0f1a2a" }}>
      <style>{`@keyframes cb-bl{0%,60%,100%{opacity:.3;transform:translateY(0)}30%{opacity:1;transform:translateY(-3px)}}
.cb-dot{width:8px;height:8px;border-radius:50%;background:#8a98ab;display:inline-block;animation:cb-bl 1.2s infinite ease-in-out}
@media (prefers-reduced-motion:reduce){.cb-dot{animation:none;opacity:.7}}
.cb-menu button:active{background:#eaf2ff}.cb-menu button:disabled{color:#97a3b4}
.cb-ta:focus{outline:2px solid ${XANH};outline-offset:0;background:#fff}
.cb-side{display:none}
.cb-q{display:block;width:100%;text-align:left;font:inherit;font-size:15px;line-height:1.3;color:#0f1a2a;background:#fff;border:1px solid #d5dde8;border-radius:12px;padding:9px 12px;cursor:pointer}
.cb-q:hover:not(:disabled){background:#eaf2ff;border-color:#b9d3f5}.cb-q:disabled{color:#97a3b4;cursor:default}
.cb-anh{position:relative;padding:0;border:0;border-radius:12px;overflow:hidden;cursor:pointer;background:#e2e9f1;aspect-ratio:4/3}
.cb-anh:disabled{opacity:.6;cursor:default}.cb-anh img{width:100%;height:100%;object-fit:cover;display:block}
.cb-anh span{position:absolute;left:0;right:0;bottom:0;padding:14px 8px 6px;font-size:13px;font-weight:600;color:#fff;text-align:left;background:linear-gradient(transparent,rgba(0,0,0,.6))}
.cb-chip{font:inherit;font-size:14px;color:${XANH};background:#fff;border:1px solid #b9d3f5;border-radius:999px;padding:6px 12px;cursor:pointer}
.cb-chip:hover:not(:disabled){background:#eaf2ff}.cb-chip:disabled{color:#97a3b4;cursor:default}
@media (min-width:1024px){
  .cb-co-khoi{gap:24px;padding:20px 24px;box-sizing:border-box;align-items:stretch}
  .cb-co-khoi .cb-phone{width:430px!important;max-width:430px!important;flex:none;border-radius:30px;overflow:hidden}
  .cb-co-khoi .cb-side{display:flex;flex-direction:column;gap:14px;width:300px;flex:none;overflow-y:auto;padding:2px}
}
@media (min-width:1280px){.cb-co-khoi .cb-side{width:340px}}`}</style>
      {CHAT_PANELS && (
        <aside className="cb-side" aria-label="Câu hỏi mẫu">
          <TheNoi tieuDe="Câu hỏi mẫu">
            {CHAT_PANELS.nhom.map((n) => (
              <div key={n.ten} style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: "#5b6b80", textTransform: "uppercase", letterSpacing: 0.4, margin: "4px 2px 6px" }}>{n.ten}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {n.cau.map((c) => (
                    <button key={c} type="button" className="cb-q" disabled={ban} onClick={() => void gui(c)}>
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </TheNoi>
        </aside>
      )}
      <div className="cb-phone" style={{ width: "100%", maxWidth: 520, height: "100%", display: "flex", flexDirection: "column", background: "#e2e9f1", position: "relative", boxShadow: "0 0 40px rgba(15,26,42,.18)" }}>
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

        <main ref={khung} role="log" aria-live="polite" aria-label={`Cuộc trò chuyện với ${BRAND.name}`} style={{ flex: 1, overflowY: "auto", padding: "16px 12px 28px", scrollPaddingBottom: 28, display: "flex", flexDirection: "column", gap: 10, WebkitOverflowScrolling: "touch" }}>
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
                    {/* Gợi ý câu hỏi tiếp, nút xám như nút của Zalo OA; chỉ ở tin trả lời cuối. */}
                    {m.id === idBotCuoi && !ban && goiY.length > 0 && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {goiY.map((g) => (
                          <button key={g} type="button" onClick={() => void gui(g)} style={{ font: "inherit", fontSize: 16, fontWeight: 500, color: "#fff", background: "#a3a9b1", border: 0, borderRadius: 10, padding: "11px 12px", textAlign: "center", cursor: "pointer", minHeight: 44, lineHeight: 1.3 }}>
                            {g}
                          </button>
                        ))}
                      </div>
                    )}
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
              // Bộ gõ (Telex/VNI) còn đang ghép chữ: Enter lúc này là để CHỐT chữ, không phải gửi. Gửi lúc
              // đó thì ô nhập bị xoá trước khi bộ gõ chốt, và đoạn vừa chốt hiện lại trong ô.
              if (e.nativeEvent.isComposing || e.keyCode === 229) return;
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
      {CHAT_PANELS && (
        <aside className="cb-side" aria-label="Ảnh và chuyên khoa">
          <TheNoi tieuDe="Ảnh minh họa">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {CHAT_PANELS.anh.map((a) => (
                <button key={a.url} type="button" className="cb-anh" disabled={ban} onClick={() => void gui(a.hoi)} title={a.hoi}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.url} alt={a.nhan} loading="lazy" />
                  <span>{a.nhan}</span>
                </button>
              ))}
            </div>
          </TheNoi>
          <TheNoi tieuDe="Chuyên khoa">
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {CHAT_PANELS.chuyenKhoa.map((k) => (
                <button key={k.ten} type="button" className="cb-chip" disabled={ban} onClick={() => void gui(k.hoi)}>
                  {k.ten}
                </button>
              ))}
            </div>
          </TheNoi>
        </aside>
      )}
    </div>
  );
}

function TheNoi({ tieuDe, children }: { tieuDe: string; children: React.ReactNode }) {
  return (
    <section style={{ background: "#fff", borderRadius: 16, padding: 14, boxShadow: "0 1px 2px rgba(15,26,42,.08)" }}>
      <h2 style={{ margin: "0 0 10px", fontSize: 16, fontWeight: 700, color: "#0f1a2a" }}>{tieuDe}</h2>
      {children}
    </section>
  );
}
