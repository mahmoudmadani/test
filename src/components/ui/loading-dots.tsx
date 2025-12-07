import { cn } from '@/lib/utils';

const LoadingDots = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => {
  return (
    <div
      className={cn('flex items-center justify-center gap-2', className)}
      {...props}
    >
      <div className="h-2.5 w-2.5 animate-pulse rounded-full bg-primary [animation-delay:-0.3s]" />
      <div className="h-2.5 w-2.5 animate-pulse rounded-full bg-primary [animation-delay:-0.15s]" />
      <div className="h-2.5 w-2.5 animate-pulse rounded-full bg-primary" />
    </div>
  );
};

export { LoadingDots };
