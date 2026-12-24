const PILLS = [
  { label: "Python", className: "float-pill-a" },
  { label: "İngilizce", className: "float-pill-b" },
  { label: "Gitar", className: "float-pill-c" },
  { label: "Tasarım", className: "float-pill-d" },
  { label: "Fotoğrafçılık", className: "float-pill-e" },
  { label: "Yoga", className: "float-pill-f" },
];

export function FloatingPills() {
  return (
    <div className="floating-pills" aria-hidden="true">
      {PILLS.map((pill) => (
        <span key={pill.label} className={`float-pill ${pill.className}`}>
          {pill.label}
        </span>
      ))}
    </div>
  );
}
