import { useId } from "react";

/** The e-Report heart mark, redrawn as vector from the brand artwork. */
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  const heart =
    "M50 90C21 70 5 54 5 34.5 5 20 16 9.5 29.5 9.5c9 0 16 4.6 20.5 11.8C54.5 14.1 61.5 9.5 70.5 9.5 84 9.5 95 20 95 34.5 95 54 79 70 50 90Z";
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <clipPath id={`h${id}`}>
          <path d={heart} />
        </clipPath>
      </defs>
      <path d={heart} fill="#A8EAFC" />
      <g clipPath={`url(#h${id})`}>
        <rect x="19" y="21" width="62" height="44" rx="3" fill="#F1F0F6" />
        <path d="M19 24a3 3 0 0 1 3-3h56a3 3 0 0 1 3 3v10H19Z" fill="#4EB8FC" />
        <text x="23.5" y="31.6" fontFamily="Arial, Helvetica, sans-serif" fontWeight="700" fontSize="10.5" fill="#fff">
          e-
        </text>
        <path d="M30.5 39h4v4h4v4h-4v4h-4v-4h-4v-4h4Z" fill="#4EB8FC" />
        <path d="M43 41.5h27M43 47h27" stroke="#A8EAFC" strokeWidth="2.6" strokeLinecap="round" />
        <rect x="0" y="62" width="100" height="40" fill="#FF1E72" />
        <path
          d="M19 62h25l3.4-8.6 4.6 15.4 3.3-10 2.2 3.2H81"
          fill="none"
          stroke="#fff"
          strokeWidth="3.6"
          strokeLinejoin="round"
        />
        <path
          d="M19 62h25l3.4-8.6 4.6 15.4 3.3-10 2.2 3.2H81"
          fill="none"
          stroke="#4EB8FC"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function Logo({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark size={size} />
      <span className="text-[19px] font-semibold tracking-tight text-ink">e-Report</span>
    </span>
  );
}
