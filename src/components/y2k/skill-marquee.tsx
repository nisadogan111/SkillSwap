const DEFAULT_SKILLS = [
  "Python",
  "İngilizce",
  "Gitar",
  "Tasarım",
  "Yoga",
  "Fotoğrafçılık",
  "İspanyolca",
  "Piyano",
  "Veri analizi",
  "İletişim",
];

export function SkillMarquee({ items = DEFAULT_SKILLS }: { items?: string[] }) {
  const loop = [...items, ...items];

  return (
    <div className="skill-marquee" aria-label="Toplulukta paylaşılan beceriler">
      <p className="sr-only">{items.join(", ")}</p>
      <div className="skill-marquee-track" aria-hidden="true">
        {loop.map((item, index) => (
          <span key={`${item}-${index}`} className="skill-marquee-item">
            {item}
            <span className="skill-marquee-dot">•</span>
          </span>
        ))}
      </div>
    </div>
  );
}
