/** 3×3 dot-grid glyph from the posters — used on CTAs. Inherits currentColor. */
export function DotGrid({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden className={className} fill="currentColor">
      {[1.5, 7, 12.5].flatMap((y) => [1.5, 7, 12.5].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />))}
    </svg>
  );
}
