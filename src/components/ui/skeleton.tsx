import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("animate-pulse rounded-md bg-muted", className)} {...props} />;
}

/** A card-shaped skeleton that matches the award/star card layout */
export function CardSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden flex flex-col h-full">
      <div className="p-6 flex flex-col grow gap-4">
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-7 w-3/4" />
        <Skeleton className="h-7 w-1/2" />
        <div className="mt-auto space-y-2">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-2/5" />
        </div>
      </div>
      <Skeleton className="h-48 w-full rounded-none" />
    </div>
  );
}

/** A list-row skeleton for research / table pages */
export function RowSkeleton() {
  return (
    <div className="p-7 rounded-xl border border-border bg-card space-y-3">
      <div className="flex gap-3">
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-5 w-28 rounded-full" />
      </div>
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-4 w-1/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
    </div>
  );
}

/** Grid of N card skeletons */
export function CardSkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

/** Stack of N row skeletons */
export function RowSkeletonStack({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-5">
      {Array.from({ length: count }).map((_, i) => (
        <RowSkeleton key={i} />
      ))}
    </div>
  );
}

/** Admin table row skeleton */
export function TableRowSkeleton({
  cols,
  columns,
  rows = 1,
}: {
  cols?: number;
  columns?: number;
  rows?: number;
}) {
  const count = columns ?? cols ?? 6;
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="border-b border-border">
          {Array.from({ length: count }).map((_, i) => (
            <td key={i} className="p-4">
              <Skeleton
                className={`h-4 ${i === 0 ? "w-10 h-10 rounded-full" : i === count - 1 ? "w-12 ml-auto" : "w-full max-w-[120px]"}`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
