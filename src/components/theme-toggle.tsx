"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";

function getIsLight() {
  return document.documentElement.classList.contains("light");
}

export function ThemeToggle() {
  const [isLight, setIsLight] = React.useState(false);

  React.useEffect(() => {
    setIsLight(getIsLight());
  }, []);

  const toggleTheme = () => {
    const nextLight = !getIsLight();
    document.documentElement.classList.toggle("light", nextLight);
    document.documentElement.classList.toggle("dark", !nextLight);
    localStorage.setItem("theme", nextLight ? "light" : "dark");
    setIsLight(nextLight);
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={toggleTheme}
      aria-label={isLight ? "Koyu temaya geç" : "Açık temaya geç"}
      className="h-9 w-9 px-0"
    >
      {isLight ? (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M21 14.5A8.5 8.5 0 1 1 9.5 3 7 7 0 0 0 21 14.5Z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 3v2M12 19v2M5 12H3M21 12h-2M6.2 6.2 4.8 4.8M19.2 19.2l-1.4-1.4M17.8 6.2l1.4-1.4M4.8 19.2l1.4-1.4" />
        </svg>
      )}
    </Button>
  );
}
