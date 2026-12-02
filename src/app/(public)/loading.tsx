export default function PublicLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-8 animate-pulse">
      <div className="h-44 rounded-2xl bg-slate-200" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-2xl bg-slate-200" />
        ))}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-64 rounded-2xl bg-slate-200" />
        ))}
      </div>
    </div>
  );
}
