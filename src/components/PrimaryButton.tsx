import React from "react";
import { cn } from "@/lib/utils";

interface PrimaryButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  fullWidth?: boolean;
}

/**
 * Primary red pill button.
 * Stage 1 renders static crisp editorial states + visible focus ring;
 * Stage 4 enriches this with cursor-entry fill expansion, rolling label, and magnetic pull.
 */
export function PrimaryButton({
  children,
  className,
  fullWidth = false,
  type = "button",
  ...rest
}: PrimaryButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "group relative inline-flex items-center justify-center overflow-hidden rounded-full",
        "bg-[#C20114] text-white font-medium text-[0.9375rem] tracking-[-0.01em]",
        "px-6 py-3 min-h-[44px] cursor-pointer select-none",
        "transition-colors duration-200 hover:bg-[#9E0110]",
        "focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--accent)]",
        fullWidth && "w-full",
        className,
      )}
      {...rest}
    >
      <span className="relative z-10 inline-flex items-center gap-2 whitespace-nowrap">
        {children}
      </span>
    </button>
  );
}
