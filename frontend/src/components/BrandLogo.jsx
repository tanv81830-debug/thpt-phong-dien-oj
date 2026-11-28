import React from 'react';

export default function BrandLogo({ size = 38 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-label="THPT Phong Điền OJ"
    >
      {/* Crisp white rounded container with soft #BEDEFF border */}
      <rect x="2" y="2" width="60" height="60" rx="14" fill="#FFFFFF" stroke="#BEDEFF" strokeWidth="2" />
      {/* Top-right faceted magenta/plum ribbon (D/P upper wing) */}
      <polygon points="24,10 34,16 24,22" fill="#9A316B" />
      <polygon points="34,16 34,28 24,22" fill="#B23F7C" />
      <polygon points="34,16 44,22 34,28" fill="#8C2960" />
      <polygon points="44,22 44,34 34,28" fill="#B64380" />
      <polygon points="44,22 54,28 44,34" fill="#9A316B" />
      <polygon points="54,28 54,40 44,34" fill="#89275E" />
      <polygon points="44,34 54,40 44,46" fill="#9E336E" />
      <polygon points="34,40 44,34 44,46" fill="#A93A76" />
      {/* Bottom-left faceted amber/gold ribbon (P/D lower wing) */}
      <polygon points="24,22 34,28 24,34" fill="#F5A623" />
      <polygon points="14,28 24,22 24,34" fill="#FDB827" />
      <polygon points="14,28 24,34 14,40" fill="#F59E0B" />
      <polygon points="24,34 24,46 14,40" fill="#FBBF24" />
      <polygon points="24,34 34,40 24,46" fill="#F5A623" />
      <polygon points="34,40 34,52 24,46" fill="#FDB827" />
      <polygon points="34,40 44,46 34,52" fill="#F59E0B" />
      <polygon points="44,46 44,56 34,52" fill="#FBBF24" />
    </svg>
  );
}
