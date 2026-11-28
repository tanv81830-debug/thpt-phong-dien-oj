import React from 'react';

export default function BrandLogo({ size = 36 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-label="THPT Phong Điền OJ"
    >
      {/* Outer sleek rounded square in deep royal navy with warm gold border */}
      <rect x="2" y="2" width="44" height="44" rx="12" fill="#0F172A" />
      <rect x="3" y="3" width="42" height="42" rx="11" stroke="#F59E0B" strokeOpacity="0.65" strokeWidth="1.5" />
      {/* Subtle inner corner highlight */}
      <path d="M12 10H36" stroke="#FFFF99" strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
      {/* Geometric code chevron + PĐ monogram */}
      <path
        d="M15 18L10 24L15 30"
        stroke="#FFFF99"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M33 18L38 24L33 30"
        stroke="#FFFF99"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="24"
        y="28"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="13.5"
        fontWeight="700"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
        letterSpacing="-0.5"
      >
        PĐ
      </text>
      {/* Gold accent dot */}
      <circle cx="24" cy="36" r="1.8" fill="#F59E0B" />
    </svg>
  );
}
