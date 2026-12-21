"use client";

import { useEffect, useState } from "react";
import { AGENT_ID } from "@/lib/brand";
import { makeApi } from "@/lib/api";

const sessions = ["morning", "afternoon"] as const;
type Slot = typeof sessions[number];
type Booking = {
  id: string;
  booking_id: string;
  booking_date: string;
  customer_name: string;
  customer_phone?: string;
  sequence_number: number;
  timeslot: Slot;
  status: string;
  conversation_id?: string;
  reason_for_visit: string;
  duration_of_symptom?: string;
  current_condition?: string;
  notes?: string;
  platform: string;
  created_at: string;
};
type OpenChat = (id: string) => void;
const labels: Record<string, string> = {
  confirmed: "Đã xác nhận", cancelled: "Đã hủy", pending: "Chờ xác nhận", completed: "Đã khám",
};
const api = makeApi();
const timeZone = "Asia/Ho_Chi_Minh";
const created = new Intl.DateTimeFormat("vi-VN", {
  timeZone, hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric",
});
const weekday = new Intl.DateTimeFormat("vi-VN", { timeZone, weekday: "long" });
const today = () => new Date().toLocaleDateString("sv-SE", { timeZone });
const displayDate = (iso: string) => iso.split("-").reverse().join("/");
const slotName = { morning: "Sáng", afternoon: "Chiều" };

function planDays(day: string) {
  const base = Date.parse(day);
  return Array.from({ length: 6 }, (_, i) => new Date(base + (i - 1) * 86400000).toISOString().slice(0, 10));
}

function Icon({ name }: { name: Slot | "refresh" | "calendar" | "filter" }) {
  const colors = { morning: "text-orange-500", afternoon: "text-indigo-500", refresh: "", calendar: "", filter: "" };
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`size-[18px] shrink-0 ${colors[name]}`}>
      {name === "morning" && <><circle cx="12" cy="12" r="4" /><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" /></>}
      {name === "afternoon" && <path d="M21 13A9 9 0 1 1 11 3a8 8 0 0 0 10 10Z" />}
      {name === "refresh" && <path d="M20 10a8 8 0 1 0-1 7M20 4v6h-6" />}
      {name === "calendar" && <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4m10-4v4M3 10h18" /></>}
      {name === "filter" && <path d="M2 4h20l-8 9v7l-4-2v-5Z" />}
    </svg>
  );
}

function BookingRow({ row, onOpen }: { row: Booking; onOpen: OpenChat }) {
  const cancelled = row.status === "cancelled";
  const badge = cancelled ? "bg-rose-50 text-rose-700 ring-rose-200" :
    row.status === "pending" ? "bg-amber-50 text-amber-800 ring-amber-200" :
    "bg-emerald-50 text-emerald-700 ring-emerald-200";
  const conversation = row.conversation_id;
  return (
    <details className="group text-xs text-slate-600">
      <summary className="cursor-pointer list-none px-3 py-2.5 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3 text-slate-400 group-open:rotate-90">
            <path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
          <code className="rounded bg-zinc-900 px-1.5 py-0.5 text-[11px] font-semibold text-white">#{row.booking_id}</code>
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ring-1 ring-inset ${badge}`}>
            <span className="size-1.5 rounded-full bg-current" />{labels[row.status] ?? row.status}
          </span>
          <span className="whitespace-nowrap">Buổi {slotName[row.timeslot]} · STT {row.sequence_number}</span>
          <time dateTime={row.created_at} className="ml-auto text-slate-500">{created.format(new Date(row.created_at))}</time>
        </span>
        <span className="mt-1 flex flex-wrap items-baseline gap-x-2 pl-5">
          <strong className={cancelled ? "line-through" : "text-slate-800"}>{row.customer_name}</strong>
          {row.customer_phone && <span>{row.customer_phone}</span>}
          {row.reason_for_visit && <span className="min-w-20 flex-1 truncate">— {row.reason_for_visit}</span>}
        </span>
      </summary>
      <div className="space-y-1 border-t border-slate-100 bg-slate-50 px-5 py-3 leading-5">
        <p><b>Lý do khám</b> · {row.reason_for_visit || "Chưa ghi nhận"}</p>
        {row.duration_of_symptom && <p>Thời gian có triệu chứng · {row.duration_of_symptom}</p>}
        {row.current_condition && <p>Tình trạng hiện tại · {row.current_condition}</p>}
        <p>Ngày khám · {displayDate(row.booking_date)} · {row.platform}</p>
        {row.notes && <p className="whitespace-pre-wrap">Ghi chú · {row.notes}</p>}
        {conversation && <button className="py-1 font-medium text-blue-700 hover:underline" onClick={() => onOpen(conversation)}>Mở hội thoại →</button>}
      </div>
    </details>
  );
}

function Session({ slot, rows, total, compact, onOpen }: {
  slot: Slot; rows: Booking[]; total: number; compact: boolean; onOpen: OpenChat;
}) {
  const list = rows.filter((r) => r.timeslot === slot).sort((a, b) => a.sequence_number - b.sequence_number);
  const count = list.filter((r) => r.status !== "cancelled").length;
  const description = `${count} trên ${total} lịch trong ngày, không tính lịch đã hủy`;
  return (
    <section className="min-w-0">
      <div className={`flex items-center gap-2.5 ${compact ? "py-2" : "mb-4 border-b border-slate-100 pb-3"}`}>
        <Icon name={slot} />
        <h3 className={compact ? "text-sm font-medium" : "text-lg font-semibold"}>Buổi {slotName[slot]}</h3>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100" title={description} role="img" aria-label={description}>
          <div className="h-full bg-blue-500" style={{ width: total ? `${100 * count / total}%` : 0 }} />
        </div>
        <span className="text-xs font-medium tabular-nums text-slate-600">{count} lịch</span>
      </div>
      {!compact && (list.length ? (
        <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 shadow-xs">
          {list.map((row) => <BookingRow key={row.id} row={row} onOpen={onOpen} />)}
        </div>
      ) : <p className="rounded-xl border border-dashed border-slate-200 py-9 text-center text-sm text-slate-500">Chưa có lịch buổi {slotName[slot].toLowerCase()}</p>)}
    </section>
  );
}

export function BookingsPanel({ onOpen }: { onOpen: OpenChat }) {
  const [day, setDay] = useState(today);
  const [plan, setPlan] = useState(false);
  const [filter, setFilter] = useState("all");
  const [refresh, setRefresh] = useState(0);
  const dates = day ? (plan ? planDays(day) : [day]) : [];
  const start = dates[0];
  const end = dates.at(-1);
  const requestKey = `${start}/${end}/${refresh}`;
  const [result, setResult] = useState<{ key: string; data?: Booking[] }>();
  const rows = result?.key === requestKey ? result.data : undefined;

  useEffect(() => {
    if (!start || !end) return;
    const controller = new AbortController();
    const { signal } = controller;
    const query = new URLSearchParams({ start_date: start, end_date: end, limit: "1000" });
    api<Booking[]>(`/agents/${AGENT_ID}/medical-bookings?${query}`, { signal, cache: "no-store" })
      .then((data) => { if (!signal.aborted) setResult({ key: requestKey, data }); })
      .catch(() => { if (!signal.aborted) setResult({ key: requestKey }); });
    return () => controller.abort();
  }, [start, end, requestKey]);

  const slots = sessions.filter((slot) => filter === "all" || filter === slot);
  const visible = rows?.filter((r) => slots.includes(r.timeslot) && r.status !== "cancelled");
  return (
    <div className="min-h-0 flex-1 overflow-auto bg-white text-slate-900 [overflow-wrap:anywhere]">
      <header className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
        <span className="rounded-xl bg-linear-to-br from-violet-500 to-fuchsia-500 p-2 text-white shadow-md"><Icon name="calendar" /></span>
        <h1 className="text-lg font-bold tracking-tight">Lịch khám</h1>
        <button className="ml-auto flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm hover:bg-slate-100" onClick={() => setRefresh((n) => n + 1)}>
          <Icon name="refresh" />Làm mới
        </button>
      </header>
      <div className="p-3 md:p-4">
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 p-2 text-sm sm:gap-3">
          <span className="hidden text-slate-500 sm:block"><Icon name="calendar" /></span>
          <input type="date" aria-label="Ngày khám" className="h-9 min-w-36 flex-1 rounded-lg border border-slate-200 px-2 sm:max-w-48" value={day} onChange={(e) => setDay(e.target.value)} />
          <span className="hidden text-slate-500 sm:block"><Icon name="filter" /></span>
          <select aria-label="Lọc theo buổi" className="h-9 rounded-lg border border-slate-200 bg-white px-2 sm:w-36" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">Cả ngày</option>
            <option value="morning">Buổi sáng</option>
            <option value="afternoon">Buổi chiều</option>
          </select>
          <div className="flex rounded-lg border border-slate-100 bg-zinc-50 p-1 text-xs font-medium">
            {["Theo ngày", "Kế hoạch"].map((label, i) => (
              <button key={label} aria-pressed={plan === !!i} className="rounded-md px-2.5 py-1.5 aria-pressed:bg-white aria-pressed:shadow-sm" onClick={() => setPlan(!!i)}>{label}</button>
            ))}
          </div>
          {visible && <span className="ml-auto rounded-full border border-slate-200 px-2 py-1 text-xs" title="Không tính lịch đã hủy">Tổng: {visible.length}</span>}
        </div>
        {!day ? <p>Chọn ngày khám.</p> : !rows ? (
          <p role="status">{result?.key === requestKey ? "Không tải được lịch. Kiểm tra quyền xem lịch khám hoặc thử lại." : "Đang tải lịch…"}</p>
        ) : (
          <>
            {rows.length === 1000 && <p role="status" className="mb-3 text-sm text-amber-800">Chỉ hiển thị 1.000 lịch đầu tiên. Số liệu có thể chưa đầy đủ.</p>}
            <div className={plan ? "grid gap-4 md:grid-cols-2 xl:grid-cols-3" : ""}>
              {dates.map((date) => {
                const daily = rows.filter((r) => r.booking_date === date);
                const total = daily.filter((r) => r.status !== "cancelled").length;
                const content = slots.map((slot) => <Session key={slot} slot={slot} rows={daily} total={total} compact={plan} onOpen={onOpen} />);
                if (!plan) return <div key={date} className={`grid gap-4 ${slots.length === 2 ? "md:grid-cols-2" : ""}`}>{content}</div>;
                return (
                  <article key={date} className={`overflow-hidden rounded-xl border ${date === today() ? "border-blue-300 ring-2 ring-blue-50" : "border-slate-200"}`}>
                    <button className="flex w-full items-center justify-between bg-slate-50 p-3 text-sm font-semibold hover:bg-blue-50" onClick={() => { setDay(date); setPlan(false); }}>
                      {date === today() ? "Hôm nay" : weekday.format(new Date(date))} · {displayDate(date)} <span className="text-blue-600">Xem →</span>
                    </button>
                    <div className="p-3">{content}</div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
