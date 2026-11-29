import { cn } from "@/lib/cn";

/** A green disc cut by a red diagonal — the lie and the truth in one mark. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("h-7 w-7", className)} aria-hidden="true">
      <defs>
        <clipPath id="fg-disc">
          <circle cx="16" cy="16" r="13" />
        </clipPath>
        <linearGradient id="fg-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d6ffe4" />
          <stop offset="1" stopColor="#1fd17a" />
        </linearGradient>
        <linearGradient id="fg-r" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff8aa0" />
          <stop offset="1" stopColor="#d9163e" />
        </linearGradient>
      </defs>
      <g clipPath="url(#fg-disc)">
        <rect width="32" height="32" fill="url(#fg-g)" />
        <polygon points="32,0 32,32 0,32" fill="url(#fg-r)" transform="translate(-3 3) rotate(0)" />
      </g>
      <circle cx="16" cy="16" r="13" fill="none" stroke="rgba(255,255,255,0.35)" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="text-[15px] font-semibold tracking-tight text-fg">
        False<span className="font-display text-[19px] font-normal italic text-lie">Green</span>
      </span>
    </span>
  );
}
