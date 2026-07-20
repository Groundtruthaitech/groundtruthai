/**
 * SpatialPulseMarker — map/3D point marker (design.md §7.7).
 * Core dot (cyan or gold) + 2 expanding rings staggered 1.2s apart
 * (fade at 70% scale) + 4-direction tick marks.
 */
import { cn } from '@/lib/utils';

interface SpatialPulseMarkerProps {
  /** Signal color: cyan = live sensing, gold = concluded anomaly. Default 'cyan'. */
  color?: 'cyan' | 'gold';
  /** Overall marker box size in px. Default 40. */
  size?: number;
  /** Pause the expanding rings (e.g. for dimmed/inactive markers). */
  inactive?: boolean;
  onClick?: () => void;
  className?: string;
  label?: string;
}

export default function SpatialPulseMarker({
  color = 'gold',
  size = 40,
  inactive = false,
  onClick,
  className,
  label,
}: SpatialPulseMarkerProps) {
  const hex = color === 'gold' ? 'var(--gt-gold)' : 'var(--gt-cyan)';
  const glow = color === 'gold' ? 'shadow-gold-glow' : 'shadow-cyan-glow';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label ?? 'spatial marker'}
      className={cn('group relative block', className)}
      style={{ width: size, height: size }}
    >
      {/* expanding rings, staggered 1.2s */}
      {!inactive && (
        <>
          <span
            className="absolute inset-0 animate-pulse-ring rounded-full border"
            style={{ borderColor: hex }}
          />
          <span
            className="absolute inset-0 animate-pulse-ring rounded-full border [animation-delay:1.2s]"
            style={{ borderColor: hex }}
          />
        </>
      )}
      {/* 4-direction tick marks */}
      {[0, 90, 180, 270].map((deg) => (
        <span
          key={deg}
          className="absolute left-1/2 top-1/2 block"
          style={{
            width: 1,
            height: Math.max(4, size * 0.16),
            background: hex,
            opacity: 0.7,
            transform: `translate(-50%,-50%) rotate(${deg}deg) translateY(-${size / 2 + 2}px)`,
            transformOrigin: 'center',
          }}
        />
      ))}
      {/* core dot */}
      <span
        className={cn(
          'absolute left-1/2 top-1/2 block -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform duration-micro group-hover:scale-125',
          glow,
        )}
        style={{ width: Math.max(6, size * 0.2), height: Math.max(6, size * 0.2), background: hex }}
      />
    </button>
  );
}
