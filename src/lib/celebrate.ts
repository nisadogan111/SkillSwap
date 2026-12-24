import { prefersReducedMotion } from "@/lib/motion";

const SPARKLE_COLORS = ["#ff4fd8", "#dde3ee", "#e9be63", "#1d6fe0", "#8b5cf6", "#f6f7fb"];

function spawnBurst(x: number, y: number, count: number, spread: number) {
  if (typeof document === "undefined" || prefersReducedMotion()) return;

  const layer = document.createElement("div");
  layer.className = "celebrate-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);

  for (let i = 0; i < count; i += 1) {
    const particle = document.createElement("span");
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const distance = spread * (0.45 + Math.random() * 0.7);
    particle.className = "celebrate-spark";
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;
    particle.style.background = SPARKLE_COLORS[i % SPARKLE_COLORS.length];
    particle.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
    particle.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
    particle.style.animationDelay = `${Math.random() * 80}ms`;
    layer.appendChild(particle);
  }

  window.setTimeout(() => layer.remove(), 1100);
}

export function sparkleAt(x: number, y: number) {
  spawnBurst(x, y, 7, 28);
}

export function celebrateSuccess() {
  if (typeof window === "undefined") return;
  spawnBurst(window.innerWidth / 2, Math.min(window.innerHeight * 0.28, 220), 18, 92);
}
