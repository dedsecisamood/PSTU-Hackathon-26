import { ImageResponse } from "next/og";

const heart =
  "M50 90C21 70 5 54 5 34.5 5 20 16 9.5 29.5 9.5c9 0 16 4.6 20.5 11.8C54.5 14.1 61.5 9.5 70.5 9.5 84 9.5 95 20 95 34.5 95 54 79 70 50 90Z";

/** Square PNG app icon (white tile, heart mark) for iOS/Android home screens. */
export function appIcon(size: number) {
  const inner = Math.round(size * 0.74);
  return new ImageResponse(
    (
      <div style={{ width: size, height: size, background: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width={inner} height={inner} viewBox="0 0 100 100">
          <defs>
            <clipPath id="h">
              <path d={heart} />
            </clipPath>
          </defs>
          <path d={heart} fill="#A9D4F0" />
          <g clipPath="url(#h)">
            <rect x="19" y="21" width="62" height="44" rx="3" fill="#F1F0F6" />
            <path d="M19 24a3 3 0 0 1 3-3h56a3 3 0 0 1 3 3v10H19Z" fill="#4A9BD1" />
            <path d="M30.5 39h4v4h4v4h-4v4h-4v-4h-4v-4h4Z" fill="#4A9BD1" />
            <path d="M43 41.5h27M43 47h27" stroke="#A9D4F0" strokeWidth="2.6" strokeLinecap="round" />
            <rect x="0" y="62" width="100" height="40" fill="#EF4B5F" />
            <path d="M19 62h25l3.4-8.6 4.6 15.4 3.3-10 2.2 3.2H81" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinejoin="round" />
            <path d="M19 62h25l3.4-8.6 4.6 15.4 3.3-10 2.2 3.2H81" fill="none" stroke="#4A9BD1" strokeWidth="1.8" strokeLinejoin="round" />
          </g>
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
