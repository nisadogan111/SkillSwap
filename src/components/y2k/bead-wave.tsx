export function BeadWave({ className }: { className?: string }) {
  const beads = [];
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 36; col += 1) {
      const wave = Math.sin((col / 36) * Math.PI * 2 + row * 0.45) * 10;
      const colors = ["#f6f7fb", "#1d6fe0", "#67e8f9", "#dde3ee"];
      beads.push({
        key: `${row}-${col}`,
        cx: 8 + col * 16 + (row % 2) * 8,
        cy: 18 + row * 12 + wave,
        fill: colors[(row + col) % colors.length],
      });
    }
  }

  return (
    <svg
      className={className}
      viewBox="0 0 600 92"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {beads.map((bead) => (
        <circle key={bead.key} cx={bead.cx} cy={bead.cy} r="3.1" fill={bead.fill} opacity="0.9" />
      ))}
    </svg>
  );
}
