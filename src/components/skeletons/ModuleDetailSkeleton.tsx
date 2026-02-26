import { Skeleton } from '@/components/ui/skeleton';

export function ModuleDetailSkeleton() {
  return (
    <div className="px-3 py-4 md:px-6 lg:px-8 max-w-5xl mx-auto space-y-4 lg:space-y-6">
      {/* Back Button */}
      <Skeleton className="h-8 w-24" />

      {/* Video Player Area */}
      <Skeleton className="h-48 md:h-64 rounded-xl" />

      {/* Title */}
      <Skeleton className="h-7 w-3/4" />

      {/* Description */}
      <div className="space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>

      {/* Progress Bar */}
      <Skeleton className="h-2 w-full rounded-full" />

      {/* Action Button */}
      <Skeleton className="h-12 w-full rounded-xl" />
    </div>
  );
}
