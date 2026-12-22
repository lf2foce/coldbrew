const videoUrl = "/dkna-demo/despina.mp4";

export function DemoPlayer() {
  return (
    <>
      <video
        className="aspect-video w-full rounded-2xl bg-slate-900 shadow-lg"
        src={videoUrl} controls playsInline preload="metadata" poster="/dkna-demo/poster.jpg"
      >
        <track src="/dkna-demo/vi.vtt" kind="subtitles" srcLang="vi" label="Tiếng Việt" />
      </video>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
        <span>Thuyết minh tiếng Việt · Gemini Despina</span>
        <a href={videoUrl} className="font-semibold text-blue-700 hover:underline">Mở MP4 ↗</a>
      </div>
    </>
  );
}
