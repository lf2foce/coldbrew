"use client";

import { useRef, useState } from "react";

const tracks = [
  { name: "Despina", file: "despina" },
  { name: "Leda", file: "leda" },
  { name: "Nhạc nền", file: "nhac" },
];
const url = (index: number) => `/dkna-demo/${tracks[index].file}.mp4`;

export function DemoPlayer() {
  const ref = useRef<HTMLVideoElement>(null);
  const [index, setIndex] = useState(0);
  const [error, setError] = useState(false);

  function select(next: number) {
    const video = ref.current;
    if (!video) return;
    const position = video.ended ? 0 : video.currentTime;
    setError(false);
    if (index !== next || video.error) {
      setIndex(next);
      video.src = url(next);
      video.currentTime = position;
    }
    video.muted = false;
    void video.play().catch((reason) => {
      if (reason.name !== "AbortError") setError(true);
    });
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Chọn âm thanh">
        <span className="mr-1 w-full text-sm font-medium sm:w-auto">Thuyết minh tiếng Việt</span>
        {tracks.map((track, i) => (
          <button key={track.file} type="button" aria-pressed={index === i} onClick={() => select(i)}
            className="cursor-pointer rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium hover:border-blue-500 aria-pressed:border-blue-700 aria-pressed:bg-blue-700 aria-pressed:text-white">
            {track.name}
          </button>
        ))}
      </div>
      <video ref={ref} className="aspect-video w-full rounded-2xl bg-slate-900 shadow-lg"
        src={url(0)} controls playsInline preload="metadata" poster="/dkna-demo/poster.jpg"
        onError={() => setError(true)} onPlaying={() => setError(false)}>
        <track src="/dkna-demo/vi.vtt" kind="subtitles" srcLang="vi" label="Tiếng Việt" />
      </video>
      {error && <p role="alert" className="mt-3 text-rose-800">Chưa phát được video. Hãy bấm phát hoặc mở tệp MP4 bên dưới.</p>}
      <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm text-slate-600">
        <span>Giọng đọc AI của Gemini · Chọn giọng để nghe từ vị trí đang xem.</span>
        <a href={url(index)} className="font-semibold text-blue-700 hover:underline">Mở MP4 · {tracks[index].name} ↗</a>
      </div>
    </>
  );
}
