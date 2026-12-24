// Karşılıklı eşleşme skoru en az 2'dir (her yönde bir beceri). Yüzde, kartlardaki halka için görsel bir özet.
export function compatibilityPercent(score: number): number {
  if (!Number.isFinite(score) || score <= 0) return 0;
  return Math.min(99, 46 + Math.round(score) * 12);
}
