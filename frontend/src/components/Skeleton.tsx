/**
 * Skeleton loading placeholder component.
 */
interface SkeletonProps {
  height?: number | string;
  width?: number | string;
  className?: string;
}

export function Skeleton({ height = 20, width = '100%', className = '' }: SkeletonProps) {
  return (
    <div
      className={`skeleton ${className}`}
      style={{ height, width }}
    />
  );
}

export function SkeletonCard({ rows = 4 }: { rows?: number }) {
  return (
    <div className="card p-5 space-y-3">
      <Skeleton height={24} width="60%" />
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} height={16} width={`${100 - i * 10}%`} />
      ))}
    </div>
  );
}

export function SkeletonChart() {
  return (
    <div className="card p-5">
      <Skeleton height={20} width="40%" className="mb-4" />
      <Skeleton height={200} />
    </div>
  );
}
