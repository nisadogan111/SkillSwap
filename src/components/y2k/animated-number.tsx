type AnimatedNumberProps = {
  value: number;
  durationMs?: number;
  className?: string;
};

export function AnimatedNumber({
  value,
  className,
}: AnimatedNumberProps) {
  return (
    <span className={className} aria-label={String(value)}>
      {value}
    </span>
  );
}
