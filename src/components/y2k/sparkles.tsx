export function Sparkles() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <span className="sparkle-dot left-[8%] top-[18%]" />
      <span className="sparkle-dot left-[22%] top-[72%] [animation-delay:0.6s]" />
      <span className="sparkle-dot right-[14%] top-[24%] [animation-delay:1.1s]" />
      <span className="sparkle-dot right-[28%] bottom-[16%] [animation-delay:1.7s]" />
      <span className="sparkle-dot left-[48%] top-[12%] h-2 w-2 [animation-delay:0.3s]" />
    </div>
  );
}
