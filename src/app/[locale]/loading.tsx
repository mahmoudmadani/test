import { LoadingDots } from '@/components/ui/loading-dots';

export default function Loading() {
  // You can add any UI inside Loading, including a Skeleton.
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <LoadingDots />
    </div>
  );
}
