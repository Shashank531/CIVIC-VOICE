import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, Menu, X } from "lucide-react";
import { GitHubIcon } from "@/components/GitHubIcon";
import { CivicVoiceLogo } from "@/components/CivicVoiceLogo";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ThemeToggleButton2 } from "@/components/skiper/skiper4";
import { useAuth } from "@/context/AuthContext";
import type { ComingSoonPayload } from "@/components/ComingSoonModal";
import { cn } from "@/lib/utils";

interface HeaderProps {
  onOpenComingSoon?: (payload: ComingSoonPayload) => void;
}

export function Header({ onOpenComingSoon: _onOpenComingSoon }: HeaderProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const lastYRef = useRef(0);

  useEffect(() => {
    lastYRef.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastYRef.current;
      setScrolled(y > 24);

      if (menuOpen || y <= 88) {
        setHidden(false);
      } else if (delta > 6) {
        setHidden(true);
      } else if (delta < -4) {
        setHidden(false);
      }
      lastYRef.current = y;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <header
      className={cn(
        "fixed top-0 inset-x-0 z-30 border-b transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
        "focus-within:translate-y-0",
        hidden ? "-translate-y-full" : "translate-y-0",
        scrolled
          ? "border-[var(--rule)] bg-[var(--bg)]/94 backdrop-blur-xs"
          : "border-[var(--rule)]/75 bg-[var(--bg)]/88",
      )}
    >
      <div className="civic-container flex h-16 md:h-[72px] items-center justify-between gap-4">
        <a
          href="#top"
          aria-label="Civic Voice — back to top"
          className="shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
        >
          <CivicVoiceLogo size="sm" />
        </a>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium text-[var(--muted)] whitespace-nowrap"
        >
          <a
            href="#how-it-works"
            className="whitespace-nowrap transition-colors hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-sm"
          >
            How it works
          </a>
          <NavLink
            to="/departments"
            className={({ isActive }) =>
              cn(
                "whitespace-nowrap transition-colors hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-sm",
                isActive && "text-[var(--accent)]",
              )
            }
          >
            Departments
          </NavLink>
          <NavLink
            to="/analytics"
            className={({ isActive }) =>
              cn(
                "whitespace-nowrap transition-colors hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-sm",
                isActive && "text-[var(--accent)]",
              )
            }
          >
            Analytics
          </NavLink>
          <NavLink
            to="/about"
            className={({ isActive }) =>
              cn(
                "whitespace-nowrap transition-colors hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-sm",
                isActive && "text-[var(--accent)]",
              )
            }
          >
            About
          </NavLink>
          {user && (
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                cn(
                  "whitespace-nowrap transition-colors hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-sm",
                  isActive && "text-[var(--accent)]",
                )
              }
            >
              Dashboard
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2.5 lg:gap-3 shrink-0">
          <a
            href="https://github.com/Shashank531/CIVIC-VOICE"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open GitHub repository"
            title="View source on GitHub"
            className="hidden sm:inline-flex size-11 items-center justify-center rounded-full border border-[var(--rule-strong)] text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] shrink-0"
          >
            <GitHubIcon className="h-4 w-4" />
          </a>

          <ThemeToggleButton2 className="size-11 p-2 shrink-0" />

          {user ? (
            <Link
              to="/dashboard"
              className="hidden md:inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--rule-strong)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{user.user_code}</span>
            </Link>
          ) : (
            <Link
              to="/sign-in"
              className="hidden md:inline-flex min-h-11 items-center whitespace-nowrap px-3 text-sm font-medium text-[var(--text)] transition-colors hover:text-[var(--accent)] rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              Sign in
            </Link>
          )}

          <PrimaryButton
            onClick={() => navigate("/file")}
            className="hidden sm:inline-flex px-4 lg:px-5 py-2 min-h-11 text-sm"
          >
            File a complaint
          </PrimaryButton>

          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-panel"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex md:hidden h-11 w-11 items-center justify-center rounded-full border border-[var(--rule-strong)] text-[var(--text)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            {menuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          id="mobile-nav-panel"
          className="md:hidden border-t border-[var(--rule)] bg-[var(--bg)] px-5 py-5"
        >
          <nav aria-label="Mobile" className="flex flex-col gap-3 text-base font-medium">
            <a
              href="#how-it-works"
              onClick={() => setMenuOpen(false)}
              className="inline-flex min-h-11 items-center text-[var(--text)]"
            >
              How it works
            </a>
            <NavLink
              to="/departments"
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                cn("inline-flex min-h-11 items-center", isActive ? "text-[var(--accent)]" : "text-[var(--text)]")
              }
            >
              Departments
            </NavLink>
            <NavLink
              to="/analytics"
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                cn("inline-flex min-h-11 items-center", isActive ? "text-[var(--accent)]" : "text-[var(--text)]")
              }
            >
              Model Analytics
            </NavLink>
            <NavLink
              to="/about"
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                cn("inline-flex min-h-11 items-center", isActive ? "text-[var(--accent)]" : "text-[var(--text)]")
              }
            >
              About
            </NavLink>
            {user && (
              <NavLink
                to="/dashboard"
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  cn("inline-flex min-h-11 items-center", isActive ? "text-[var(--accent)]" : "text-[var(--text)]")
                }
              >
                Dashboard ({user.user_code})
              </NavLink>
            )}
            <div className="mt-2 flex flex-col gap-2.5 border-t border-[var(--rule)] pt-4">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  navigate(user ? "/dashboard" : "/sign-in");
                }}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-[var(--rule-strong)] text-sm font-medium text-[var(--text)] cursor-pointer"
              >
                {user ? `Dashboard (${user.user_code})` : "Sign in"}
              </button>
              <PrimaryButton
                fullWidth
                onClick={() => {
                  setMenuOpen(false);
                  navigate("/file");
                }}
              >
                File a complaint
              </PrimaryButton>
              <a
                href="https://github.com/Shashank531/CIVIC-VOICE"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[var(--rule-strong)] text-sm font-medium text-[var(--text)]"
              >
                <GitHubIcon className="h-4 w-4" />
                <span>GitHub Repository</span>
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
