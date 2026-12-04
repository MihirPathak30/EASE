interface EaseLogoProps {
  size?: number;
  className?: string;
}

/**
 * Bespoke EASE brand mark: orbital transit arc + 3 aerodynamic E bars
 * styled in the Antigravity palette (#121317, #537fc4, #fdfdfe).
 */
export function EaseLogo({ size = 38, className = "" }: EaseLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-label="EASE logo"
    >
      <rect width="64" height="64" rx="16" fill="#121317" />
      <rect
        x="1.5"
        y="1.5"
        width="61"
        height="61"
        rx="14.5"
        stroke="#45474d"
        strokeOpacity="0.7"
        strokeWidth="1.5"
      />
      <path
        d="M13 42C19 22 36 14 51 17"
        stroke="#537fc4"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M21 24H45"
        stroke="#fdfdfe"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M19 32H40"
        stroke="#537fc4"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M23 40H46"
        stroke="#fdfdfe"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="49" cy="17.5" r="3.5" fill="#7aa4e8" />
    </svg>
  );
}
