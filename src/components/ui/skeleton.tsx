interface SkeletonTextProps {
  lines?: number;
}

/**
 * Grey bars standing in for text while it loads; Polaris web components have no skeleton.
 * Hidden from assistive tech, so the caller marks the loading region with `aria-busy`.
 */
export function SkeletonText({ lines = 3 }: SkeletonTextProps) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3">
      {Array.from({ length: lines }, (_, index) => (
        <div
          key={index}
          className={`h-2 animate-pulse rounded-full bg-pui-hover motion-reduce:animate-none ${
            lines > 1 && index === lines - 1 ? "w-4/5" : "w-full"
          }`}
        />
      ))}
    </div>
  );
}
