import React from "react";

export function SharanLogoMark({
  className = "h-10 w-10",
  logoUrl,
}: {
  className?: string;
  logoUrl?: string | null;
}) {
  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoUrl}
        alt="Sharan Silks Crest"
        className={`${className} rounded-full border border-[#C69A50]/70 object-cover`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      fill="none"
      aria-label="Sharan Silks Heritage Crest"
    >
      <defs>
        <radialGradient id="sharanBg" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#4A1114" />
          <stop offset="100%" stopColor="#1E0405" />
        </radialGradient>
        <linearGradient id="sharanGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E6C58B" />
          <stop offset="50%" stopColor="#C69A50" />
          <stop offset="100%" stopColor="#9C7332" />
        </linearGradient>
      </defs>

      {/* Outer medallion */}
      <circle cx="32" cy="32" r="30" fill="url(#sharanBg)" stroke="url(#sharanGold)" strokeWidth="1.8" />
      <circle
        cx="32"
        cy="32"
        r="26.5"
        stroke="url(#sharanGold)"
        strokeWidth="0.7"
        strokeDasharray="2 1.5"
        opacity="0.85"
      />

      {/* Top royal lotus crown */}
      <path
        d="M32 10C30.2 13.8 27.6 16 25 16.5C27.4 18 29.8 18.2 32 16.8C34.2 18.2 36.6 18 39 16.5C36.4 16 33.8 13.8 32 10Z"
        fill="url(#sharanGold)"
      />
      <path
        d="M21 19C23.5 18.5 26 19.5 27.5 21.5M43 19C40.5 18.5 38 19.5 36.5 21.5"
        stroke="url(#sharanGold)"
        strokeWidth="1.1"
        strokeLinecap="round"
      />

      {/* Horizontal filigree dividers */}
      <path d="M12 25.5H52M12 39.5H52" stroke="url(#sharanGold)" strokeWidth="0.8" opacity="0.85" />

      {/* Centered Heritage Wordmark */}
      <text
        x="32"
        y="35"
        textAnchor="middle"
        fill="#E6C58B"
        fontSize="9.2"
        fontWeight="700"
        fontFamily="Georgia, 'Times New Roman', serif"
        letterSpacing="1.1"
      >
        SHARAN
      </text>

      {/* Bottom lotus motif */}
      <path
        d="M32 53C30.5 49.8 27.8 47.8 24.5 47.4C27.2 45.8 29.8 45.6 32 47C34.2 45.6 36.8 45.8 39.5 47.4C36.2 47.8 33.5 49.8 32 53Z"
        fill="url(#sharanGold)"
      />
    </svg>
  );
}
