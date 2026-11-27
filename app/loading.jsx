import { Skeleton } from '@/components/ui/skeleton';
export default function Loading() {
  return (
    <main
      className="mx-auto max-w-6xl space-y-10 px-6 py-16"
      aria-label="載入履歷 / Loading resume"
    >
      <Skeleton className="h-10 w-36" />
      <div className="grid gap-10 md:grid-cols-2">
        <div className="space-y-5">
          <Skeleton className="h-16 w-3/4" />
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-24 w-full" />
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
      <Skeleton className="h-72 w-full" />
    </main>
  );
}
