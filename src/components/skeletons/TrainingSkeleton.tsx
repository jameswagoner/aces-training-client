import { Skeleton } from '@/components/ui/skeleton';

export function TrainingSkeleton() {
  return (
    <div className="py-4 max-w-7xl mx-auto w-full space-y-4 lg:space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-4 px-4 md:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row gap-4">
          <Skeleton className="h-10 w-full max-w-md" />
          <div className="hidden lg:flex gap-2 items-center">
            <Skeleton className="h-8 w-20 rounded-full" />
            <Skeleton className="h-8 w-20 rounded-full" />
            <Skeleton className="h-8 w-20 rounded-full" />
            <Skeleton className="h-8 w-20 rounded-full" />
          </div>
        </div>
      </div>

      {/* Module List */}
      <div className="px-4 md:px-6 lg:px-8 space-y-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
      </div>
    </div>
  );
}
