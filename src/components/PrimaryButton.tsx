import React, { useRef } from "react";
import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";

interface PrimaryButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  fullWidth?: boolean;
}

/**
 * Primary red pill button:
 * - Red background (#C20114) with white text
 * - Dark fill expands cleanly from the exact cursor entry coordinate
 * - Rolling label animation on hover
 * - Subtle magnetic pull toward pointer (respects reduced motion)
 * - Crisp visible focus ring
 */
export function PrimaryButton({
  children,
  className,
  fullWidth = false,
  type = "button",
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  ...rest
}: PrimaryButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  const updateOrigin = (e: React.PointerEvent<HTMLButtonElement>) => {
    const btn = buttonRef.current;
    const fill = fillRef.current;
    if (!btn || !fill) return;

    const rect = btn.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const radius = Math.hypot(
      Math.max(x, rect.width - x),
      Math.max(y, rect.height - y),
    );

    fill.style.left = `${x}px`;
    fill.style.top = `${y}px`;
    fill.style.width = `${radius * 2.15}px`;
    fill.style.height = `${radius * 2.15}px`;
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLButtonElement>) => {
    updateOrigin(e);
    if (fillRef.current) {
      fillRef.current.style.transform = "translate(-50%, -50%) scale(1)";
    }
    onPointerEnter?.(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!reducedMotion && buttonRef.current && e.pointerType === "mouse") {
      const rect = buttonRef.current.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width - 0.5;
      const relY = (e.clientY - rect.top) / rect.height - 0.5;
      buttonRef.current.style.transform = `translate3d(${(relX * 8).toFixed(2)}px, ${(relY * 5).toFixed(2)}px, 0)`;
    }
    onPointerMove?.(e);
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    updateOrigin(e);
    if (fillRef.current) {
      fillRef.current.style.transform = "translate(-50%, -50%) scale(0)";
    }
    if (buttonRef.current) {
      buttonRef.current.style.transform = "translate3d(0px, 0px, 0)";
    }
    onPointerLeave?.(e);
  };

  return (
    <button
      ref={buttonRef}
      type={type}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={cn(
        "group relative inline-flex items-center justify-center overflow-hidden rounded-full",
        "bg-[#C20114] text-white font-medium text-[0.9375rem] tracking-[-0.01em]",
        "px-6 py-3 min-h-[44px] cursor-pointer select-none",
        "transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform",
        "focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--accent)]",
        fullWidth && "w-full",
        className,
      )}
      {...rest}
    >
      <span
        ref={fillRef}
        aria-hidden="true"
        className="pointer-events-none absolute z-0 rounded-full bg-[var(--btn-hover-fill)] transition-transform duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          left: "50%",
          top: "50%",
          width: "220%",
          height: "220%",
          transform: "translate(-50%, -50%) scale(0)",
        }}
      />

      <span className="relative z-10 inline-flex overflow-hidden leading-[1.2]">
        <span className="inline-flex items-center gap-2 whitespace-nowrap transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-[125%] motion-reduce:group-hover:translate-y-0">
          {children}
        </span>
        <span
          aria-hidden="true"
          className="absolute inset-0 inline-flex items-center justify-center gap-2 whitespace-nowrap translate-y-[125%] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 motion-reduce:hidden"
        >
          {children}
        </span>
      </span>
    </button>
  );
}
