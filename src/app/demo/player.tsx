export function DemoPlayer() {
  return (
    <video
      className="aspect-video w-full rounded-2xl bg-slate-900 shadow-lg"
      src="/dkna-demo/despina.mp4" controls playsInline preload="metadata" poster="/dkna-demo/poster.jpg"
    >
      <track src="/dkna-demo/vi.vtt" kind="subtitles" srcLang="vi" label="Tiếng Việt" />
    </video>
  );
}
