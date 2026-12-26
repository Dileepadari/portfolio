/**
 * Layout-shaped loading blocks the page skeletons compose.
 *
 * Deliberately generic: no page-specific spacing lives here, so a page
 * skeleton can arrange them into its own layout.
 *
 * @module ui
 */

import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export function SectionCardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <Skeleton className="h-5 w-40" />
      </CardHeader>
      <CardContent className="space-y-3">
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton key={i} className="h-3" style={{ width: `${90 - i * 10}%` }} />
        ))}
      </CardContent>
    </Card>
  );
}

export function GridCardSkeleton() {
  return (
    <Card className="bg-card border-border overflow-hidden">
      <Skeleton className="h-40 w-full rounded-none" />
      <CardContent className="space-y-3 p-4">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-4/5" />
        <div className="flex gap-2 pt-1">
          <Skeleton className="h-5 w-14 rounded-full" />
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>
      </CardContent>
    </Card>
  );
}

export function GridSkeleton({ count = 6, className = '' }: { count?: number; className?: string }) {
  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 ${className}`}>
      {Array.from({ length: count }).map((_, i) => <GridCardSkeleton key={i} />)}
    </div>
  );
}

export function ListRowCardSkeleton() {
  return (
    <Card className="bg-card border-border overflow-hidden">
      <div className="flex flex-col sm:flex-row">
        <Skeleton className="h-40 sm:h-auto sm:w-56 shrink-0 rounded-none" />
        <CardContent className="flex-1 space-y-3 p-4">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-1/2" />
        </CardContent>
      </div>
    </Card>
  );
}
