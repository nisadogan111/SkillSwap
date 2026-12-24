import { compatibilityPercent } from "@/lib/compatibility";
import { cn } from "@/lib/utils";

type CompatibilityRingProps = {
  score: number;
  size?: number;
  className?: string;
};

export function CompatibilityRing({
  score,
  size = 52,
  className,
}: CompatibilityRingProps) {
  const percent = compatibilityPercent(score);
  const stroke = 4;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div
      className={cn("compat-ring", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Uyum yüzde ${percent}`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          className="compat-ring-track"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
        />
        <circle
          className="compat-ring-value"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="compat-ring-label">{percent}%</span>
    </div>
  );
}
