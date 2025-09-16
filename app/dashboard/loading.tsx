/** Dashboard loading skeleton (hero + feed). */
// app/dashboard/loading.tsx
import { HeroSkeleton } from '@/components/skeletons/DashboardSkeleton';
import DashboardSkeleton from '@/components/skeletons/DashboardSkeleton';

export default function DashboardLoading() {
  return (
    <div className="h-full overflow-y-auto bg-white dark:bg-black" aria-busy="true" aria-live="polite">
      <HeroSkeleton />
      <div className="px-4 sm:px-6 py-6">
        <div className="max-w-7xl mx-auto w-full">
          <DashboardSkeleton />
        </div>
      </div>
    </div>
  );
}
