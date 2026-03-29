import { useId } from "react";

type BrandLogoProps = {
  className?: string;
  iconSize?: number;
  showText?: boolean;
  showTagline?: boolean;
};

export default function BrandLogo({
  className = "",
  iconSize = 40,
  showText = true,
  showTagline = false,
}: BrandLogoProps) {
  const baseId = useId().replace(/:/g, "");
  const gradientMain = `brand-main-${baseId}`;
  const gradientAccent = `brand-accent-${baseId}`;
  const glow = `brand-glow-${baseId}`;

  return (
    <div className={`inline-flex items-center gap-3 ${className}`.trim()}>
      <svg
        viewBox="0 0 64 64"
        width={iconSize}
        height={iconSize}
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id={gradientMain} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#2AD1C0" />
            <stop offset="1" stopColor="#0EA5E9" />
          </linearGradient>
          <linearGradient id={gradientAccent} x1="16" y1="16" x2="52" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.86" />
            <stop offset="1" stopColor="#CFFAFE" stopOpacity="0.26" />
          </linearGradient>
          <filter id={glow} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect x="8" y="8" width="48" height="48" rx="14" fill={`url(#${gradientMain})`} />
        <rect x="12" y="12" width="40" height="40" rx="11" fill="#031825" fillOpacity="0.76" />
        <path
          d="M21 20H35.5C39.2 20 42.2 23 42.2 26.7C42.2 30.3 39.2 33.3 35.5 33.3H28.6C26.8 33.3 25.4 34.8 25.4 36.6C25.4 38.4 26.8 39.8 28.6 39.8H43"
          stroke={`url(#${gradientAccent})`}
          strokeWidth="3.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter={`url(#${glow})`}
        />
        <circle cx="43.6" cy="39.8" r="3" fill="#2AD1C0" />
        <circle cx="20.5" cy="20.2" r="2.4" fill="#67E8F9" />
      </svg>

      {showText && (
        <div className="leading-tight">
          <p className="font-['Space_Grotesk'] text-sm font-bold uppercase tracking-[0.16em] text-white">
            Finance Slip
          </p>
          {showTagline && (
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-cyan-200">
              Developer Team
            </p>
          )}
        </div>
      )}
    </div>
  );
}
