import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { flushSync } from "react-dom";

export type Theme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (next: Theme) => void;
}

const STORAGE_KEY = "civic-voice-theme";
const THEME_TRANSITION_DURATION_MS = 700;

const ThemeContext = createContext<ThemeContextValue | null>(null);
let themeTransitionTimeout: number | undefined;

function getInitialTheme(): Theme {
  if (typeof window === "undefined") return "light";
  try {
    const attr = document.documentElement.dataset.theme;
    if (attr === "light" || attr === "dark") return attr;
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
    if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
  } catch {
    // Storage may be unavailable in restricted contexts
  }
  return "light";
}

function applyThemeToDocument(theme: Theme, persistOverride: boolean) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", persistOverride ? theme : "light dark");
  }
}

function transitionTheme(update: () => void) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    update();
    return;
  }

  if (typeof document.startViewTransition === "function") {
    const root = document.documentElement;
    const toggle = document.querySelector<HTMLButtonElement>(
      'button[aria-label^="Switch to"]',
    );
    const rect = toggle?.getBoundingClientRect();
    root.style.setProperty(
      "--theme-transition-x",
      `${rect ? rect.left + rect.width / 2 : window.innerWidth / 2}px`,
    );
    root.style.setProperty(
      "--theme-transition-y",
      `${rect ? rect.top + rect.height / 2 : window.innerHeight / 2}px`,
    );
    document.startViewTransition(() => flushSync(update));
    return;
  }

  const root = document.documentElement;
  root.classList.add("theme-transitioning");
  if (themeTransitionTimeout !== undefined) {
    window.clearTimeout(themeTransitionTimeout);
  }
  flushSync(update);
  themeTransitionTimeout = window.setTimeout(() => {
    root.classList.remove("theme-transitioning");
    themeTransitionTimeout = undefined;
  }, THEME_TRANSITION_DURATION_MS);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(getInitialTheme);

  const commitTheme = useCallback(
    (next: Theme, persistOverride: boolean, persist: boolean) => {
      transitionTheme(() => {
        setThemeState(next);
        applyThemeToDocument(next, persistOverride);
        if (persist) {
          try {
            localStorage.setItem(STORAGE_KEY, next);
          } catch {
            // Ignore storage write errors
          }
        }
      });
    },
    [],
  );

  const setTheme = useCallback((next: Theme) => {
    commitTheme(next, true, true);
  }, [commitTheme]);

  const toggleTheme = useCallback(() => {
    commitTheme(theme === "dark" ? "light" : "dark", true, true);
  }, [commitTheme, theme]);

  useEffect(() => {
    let hasSaved = false;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      hasSaved = saved === "light" || saved === "dark";
    } catch {
      hasSaved = false;
    }
    applyThemeToDocument(theme, hasSaved);

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleMediaChange = (event: MediaQueryListEvent) => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved === "light" || saved === "dark") return;
      } catch {
        // Ignore storage read errors
      }
      const next: Theme = event.matches ? "dark" : "light";
      commitTheme(next, false, false);
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      if (event.newValue === "light" || event.newValue === "dark") {
        commitTheme(event.newValue, true, false);
      } else {
        const sys: Theme = media.matches ? "dark" : "light";
        commitTheme(sys, false, false);
      }
    };

    media.addEventListener("change", handleMediaChange);
    window.addEventListener("storage", handleStorage);
    return () => {
      media.removeEventListener("change", handleMediaChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, [commitTheme, theme]);

  const value = useMemo(
    () => ({ theme, toggleTheme, setTheme }),
    [theme, toggleTheme, setTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}
