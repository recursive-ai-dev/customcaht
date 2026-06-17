interface SkeletonProps {
  className?: string;
  count?: number;
}

export function SkeletonRow({ className = "" }: SkeletonProps) {
  return (
    <div
      className={[
        "animate-pulse rounded-lg bg-line/40",
        className,
      ].join(" ")}
      aria-hidden="true"
    />
  );
}

export function SkeletonCard({ className = "" }: SkeletonProps) {
  return (
    <div
      className={[
        "animate-pulse rounded-2xl border border-line/40 bg-line/10 p-4",
        className,
      ].join(" ")}
      aria-hidden="true"
    >
      <div className="flex gap-4">
        <div className="h-20 w-20 shrink-0 rounded-xl bg-line/30" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-3/5 rounded bg-line/30" />
          <div className="h-3 w-2/5 rounded bg-line/20" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonMessage({ className = "" }: SkeletonProps) {
  return (
    <div
      className={[
        "animate-pulse max-w-[24rem] rounded-2xl border border-line/30 bg-line/10 px-4 py-3",
        className,
      ].join(" ")}
      aria-hidden="true"
    >
      <div className="mb-2 h-3 w-1/3 rounded bg-line/30" />
      <div className="space-y-1.5">
        <div className="h-3 w-full rounded bg-line/20" />
        <div className="h-3 w-4/5 rounded bg-line/20" />
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 8 }: SkeletonProps) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <li
          key={i}
          className="animate-pulse overflow-hidden rounded-xl border border-line/30 bg-line/10"
        >
          <div className="aspect-square bg-line/25" />
          <div className="space-y-1 p-2">
            <div className="h-2.5 w-2/3 rounded bg-line/20" />
            <div className="h-2 w-1/2 rounded bg-line/15" />
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Shows a spinner + label while data is loading via useLiveQuery.
 */
export function LoadingIndicator({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-6 text-sm text-muted" role="status">
      <svg
        className="h-5 w-5 animate-spin text-accent"
        viewBox="0 0 24 24"
        fill="none"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="3"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
        />
      </svg>
      <span>{label}</span>
    </div>
  );
}
