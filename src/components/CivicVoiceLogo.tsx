import { cn } from "@/lib/utils";

interface CivicVoiceMarkProps {
  className?: string;
}

/**
 * Vectorized emblem matching the attached Civic Voice mark:
 * classical dome with finial, pitched pediment, twin fluted columns on stepped plinth,
 * dog-eared complaint document, encircling ring, and red verification check badge.
 */
export function CivicVoiceMark({ className }: CivicVoiceMarkProps) {
  return (
    <svg
      viewBox="0 0 120 112"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("shrink-0 text-[var(--text)]", className)}
    >
      {/* Encircling grey orbit arc */}
      <path
        d="M17.5 76.5C5.5 91.5 22.5 106.5 58 103.5C94.5 100.3 114.5 83.2 108.8 66.8C106.5 60.2 102.2 56.5 98.5 54.8C103.2 58.8 104.8 64.5 103 70.6C97.8 87.8 75 95.8 53.2 96.2C27.5 96.7 13.8 87.6 19.6 77.6L17.5 76.5Z"
        fill="var(--logo-swoosh)"
      />

      {/* Dome finial */}
      <rect x="57.4" y="6" width="5.2" height="9.5" rx="2.6" fill="currentColor" />

      {/* Dome */}
      <path
        d="M34.5 34C34.5 20.4 45.8 13.2 60 13.2C74.2 13.2 85.5 20.4 85.5 34H34.5Z"
        fill="currentColor"
      />
      <rect x="31" y="35.2" width="58" height="3.2" rx="1" fill="currentColor" />

      {/* Pitched pediment */}
      <path
        d="M17 44.2L60 36.2L103 44.2V49.6L60 41.8L17 49.6V44.2Z"
        fill="currentColor"
      />

      {/* Left column 1 */}
      <rect x="24" y="51.6" width="14" height="2.8" rx="0.8" fill="currentColor" />
      <path
        d="M26.5 54.4H35.5V77.6H26.5V54.4ZM30.2 57.5V74.5H31.8V57.5H30.2Z"
        fill="currentColor"
      />
      <rect x="24" y="77.6" width="14" height="2.8" rx="0.8" fill="currentColor" />

      {/* Left column 2 */}
      <rect x="42" y="51.6" width="14" height="2.8" rx="0.8" fill="currentColor" />
      <path
        d="M44.5 54.4H53.5V77.6H44.5V54.4ZM48.2 57.5V74.5H49.8V57.5H48.2Z"
        fill="currentColor"
      />
      <rect x="42" y="77.6" width="14" height="2.8" rx="0.8" fill="currentColor" />

      {/* Stepped plinth */}
      <rect x="20" y="82.4" width="38" height="3.4" rx="0.8" fill="currentColor" />
      <rect x="15" y="87.6" width="44" height="3.4" rx="0.8" fill="currentColor" />

      {/* Document sheet */}
      <path
        d="M64.5 51.8H86.2L95.5 61.1V87.2C95.5 89.4 93.7 91.2 91.5 91.2H64.5C62.3 91.2 60.5 89.4 60.5 87.2V55.8C60.5 53.6 62.3 51.8 64.5 51.8Z"
        fill="var(--bg)"
        stroke="currentColor"
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      <path
        d="M85.5 52V61.5H95"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="67.5"
        y1="63.5"
        x2="78.5"
        y2="63.5"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <line
        x1="67.5"
        y1="71.2"
        x2="87.5"
        y2="71.2"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <line
        x1="67.5"
        y1="78.9"
        x2="81.5"
        y2="78.9"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
      />

      {/* Red checkmark badge */}
      <circle
        cx="93.5"
        cy="86"
        r="14.5"
        fill="#C20114"
        stroke="var(--bg)"
        strokeWidth="2.5"
      />
      <path
        d="M87.4 86.2L91.6 90.4L99.8 81.8"
        stroke="#FFFFFF"
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface CivicVoiceLogoProps {
  className?: string;
  showDivider?: boolean;
  size?: "sm" | "md";
}

export function CivicVoiceLogo({
  className,
  showDivider = false,
  size = "md",
}: CivicVoiceLogoProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center select-none",
        size === "sm" ? "gap-2.5" : "gap-3",
        className,
      )}
    >
      <CivicVoiceMark
        className={size === "sm" ? "h-8 w-auto" : "h-9 w-auto"}
      />
      {showDivider && (
        <span
          aria-hidden="true"
          className="h-6 w-px bg-[var(--rule-strong)]"
        />
      )}
      <span
        className={cn(
          "font-display font-semibold tracking-[-0.025em] leading-none whitespace-nowrap",
          size === "sm" ? "text-[1.15rem]" : "text-[1.32rem]",
        )}
      >
        <span className="text-[var(--text)]">Civic </span>
        <span className="text-[var(--accent)]">Voice</span>
      </span>
    </span>
  );
}
