import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    const pointerQuery = window.matchMedia(
      "(hover: hover) and (pointer: fine)",
    );
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const colorsQuery = window.matchMedia("(forced-colors: active)");
    const root = document.documentElement;

    const syncEnabled = () => {
      const nextEnabled =
        pointerQuery.matches && !motionQuery.matches && !colorsQuery.matches;
      root.classList.toggle("custom-cursor-enabled", nextEnabled);
      setEnabled(nextEnabled);
    };

    syncEnabled();
    pointerQuery.addEventListener("change", syncEnabled);
    motionQuery.addEventListener("change", syncEnabled);
    colorsQuery.addEventListener("change", syncEnabled);

    return () => {
      pointerQuery.removeEventListener("change", syncEnabled);
      motionQuery.removeEventListener("change", syncEnabled);
      colorsQuery.removeEventListener("change", syncEnabled);
      root.classList.remove("custom-cursor-enabled");
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const cursor = cursorRef.current;
    if (!cursor) return;

    const handlePointerMove = (event: PointerEvent) => {
      cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0) translate(-50%, -50%)`;

      const target = event.target instanceof Element ? event.target : null;
      const isEditable = target?.closest(
        "input, textarea, select, [contenteditable='true']",
      );
      if (isEditable) {
        cursor.style.opacity = "0";
        return;
      }

      cursor.style.opacity = "1";
    };
    const handlePointerLeave = () => {
      cursor.style.opacity = "0";
      setPressed(false);
    };
    const handlePointerDown = () => setPressed(true);
    const handlePointerUp = () => setPressed(false);
    const handlePointerOut = (event: PointerEvent) => {
      if (!event.relatedTarget) handlePointerLeave();
    };

    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    window.addEventListener("pointerdown", handlePointerDown, {
      passive: true,
    });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    window.addEventListener("pointerout", handlePointerOut);
    window.addEventListener("blur", handlePointerLeave);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointerout", handlePointerOut);
      window.removeEventListener("blur", handlePointerLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="custom-cursor pointer-events-none fixed left-0 top-0 z-[110] opacity-0"
    >
      <div
        className={cn(
          "relative flex items-center justify-center rounded-full border shadow-[0_4px_18px_rgba(12,18,12,0.2)] transition-[width,height,min-width,background-color,color,border-color,transform] duration-200 ease-out",
          "h-7 w-7 border-[var(--accent)] bg-[var(--bg)]/85 text-[var(--accent)]",
          pressed ? "scale-90" : "scale-100",
        )}
      >
        <span className="custom-cursor-orbit" />
        <span className="size-1.5 rounded-full bg-[var(--accent)]" />
      </div>
    </div>
  );
}
