"use client";

import { useEffect, useState } from "react";
import { AGENT_ID } from "@/lib/brand";
import { makeApi } from "@/lib/api";

type Booking = {
  id: string;
  customer_name: string;
  customer_phone?: string;
  sequence_number: number;
  timeslot: string;
  status: string;
  conversation_id?: string;
};
const labels: Record<string, string> = {
  confirmed: "Đã xác nhận", cancelled: "Đã hủy", pending: "Chờ xác nhận", completed: "Đã khám",
};
const api = makeApi();

export function BookingsPanel({ onOpen }: { onOpen: (id: string) => void }) {
  const [day, setDay] = useState(() => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }));
  const [refresh, setRefresh] = useState(0);
  const [rows, setRows] = useState<Booking[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!day) return;
    const controller = new AbortController();
    const { signal } = controller;
    const query = new URLSearchParams({ start_date: day, end_date: day, limit: "1000" });
    api<Booking[]>(`/agents/${AGENT_ID}/medical-bookings?${query}`, { signal, cache: "no-store" })
      .then((data) => { if (!signal.aborted) setRows(data); })
      .catch(() => { if (!signal.aborted) setError(true); });
    return () => controller.abort();
  }, [day, refresh]);

  function reload() {
    setRows(null);
    setError(false);
    setRefresh((n) => n + 1);
  }

  return (
    <div className="flex-1 overflow-auto bg-[var(--wa-panel)] p-4 md:p-7">
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-4 text-xl font-semibold">Lịch khám</h1>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <input type="date" aria-label="Ngày khám" className="rounded-lg border px-3 py-2" value={day}
            onChange={(e) => { setDay(e.target.value); reload(); }} />
          <button className="rounded-lg bg-emerald-700 px-4 py-2 text-white" onClick={reload}>Làm mới</button>
        </div>
        <div role="status" className="text-sm">
          {!day ? "Chọn ngày khám." : error ? "Không tải được lịch. Kiểm tra quyền xem lịch khám hoặc thử lại." :
            !rows ? "Đang tải lịch…" : !rows.length ? "Chưa có lịch khám trong ngày này." :
            rows.length === 1000 ? "Hiển thị 1.000 lịch đầu tiên." : `${rows.length} lịch khám`}
        </div>
        {rows?.map((row) => (
          <article key={row.id} className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
            <div>
              <p className="text-sm">{row.timeslot === "morning" ? "Sáng" : row.timeslot === "afternoon" ? "Chiều" : row.timeslot} · Số {row.sequence_number}</p>
              <h2 className="font-semibold">{row.customer_name}</h2>
              <p>{row.customer_phone}</p>
            </div>
            <div className="text-sm">
              <p>{labels[row.status] ?? row.status}</p>
              {row.conversation_id && <button className="mt-1 underline" onClick={() => onOpen(row.conversation_id!)}>Mở hội thoại</button>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
