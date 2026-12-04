export default function Loading() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-skin-bg">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 rounded-full border-2 border-skin-border border-t-skin-primary animate-spin" />
        <div className="text-sm text-skin-muted">Hämtar …</div>
      </div>
    </main>
  );
}
