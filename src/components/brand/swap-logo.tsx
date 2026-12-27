"use client";

import * as React from "react";

type SwapLogoProps = {
  className?: string;
  title?: string;
};

export function SwapLogo({ className, title }: SwapLogoProps) {
  const uid = React.useId().replace(/:/g, "");
  const bg = `swap-bg-${uid}`;
  const arrowA = `swap-arrow-a-${uid}`;
  const arrowB = `swap-arrow-b-${uid}`;

  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      role={title ? "img" : "presentation"}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient id={bg} x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2c1a24" />
          <stop offset="1" stopColor="#140c12" />
        </linearGradient>
        <linearGradient id={arrowA} x1="12" y1="18" x2="52" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff7fb" />
          <stop offset="0.42" stopColor="#f4c4d4" />
          <stop offset="1" stopColor="#d989a4" />
        </linearGradient>
        <linearGradient id={arrowB} x1="52" y1="46" x2="12" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f8f1e8" />
          <stop offset="0.5" stopColor="#e4c9a0" />
          <stop offset="1" stopColor="#c9a36a" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#${bg})`} />
      <rect
        x="1.4"
        y="1.4"
        width="61.2"
        height="61.2"
        rx="16.6"
        fill="none"
        stroke="#f3d5df"
        strokeOpacity="0.5"
      />
      <path
        d="M13 21.2h23.2v-5.1L50.4 27.2 36.2 38.3v-5.1H13a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z"
        fill={`url(#${arrowA})`}
      />
      <path
        d="M51 34.8H27.8v-5.1L13.6 40.8 27.8 51.9v-5.1H51a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Z"
        fill={`url(#${arrowB})`}
      />
      <path d="M32 27.4 36.1 32 32 36.6 27.9 32Z" fill="#fff7fb" />
      <path
        d="M46.6 13.8 47.8 16.6l2.8 1.2-2.8 1.2-1.2 2.8-1.2-2.8-2.8-1.2 2.8-1.2Z"
        fill="#fff7fb"
        opacity="0.92"
      />
    </svg>
  );
}
