export function Spinner({ size = 20, className = "" }) {
  return (
    <svg
      className={`animate-spin ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.2" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 px-5 py-4 border-b border-black/5 animate-pulse">
      <div className="w-16 h-16 rounded-full bg-black/5 shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 w-40 bg-black/5 rounded" />
        <div className="h-3 w-28 bg-black/5 rounded" />
      </div>
      <div className="h-6 w-24 bg-black/5 rounded-full" />
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-black/5 bg-white p-5 animate-pulse space-y-3">
      <div className="h-4 w-2/3 bg-black/5 rounded" />
      <div className="h-3 w-1/2 bg-black/5 rounded" />
      <div className="h-3 w-1/3 bg-black/5 rounded" />
    </div>
  );
}

export function FullPageLoader({ message = "Loading..." }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-ink/60">
      <Spinner size={28} />
      <p className="text-sm">{message}</p>
    </div>
  );
}
