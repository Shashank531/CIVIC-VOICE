import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  KeyRound,
  Loader2,
  UserPlus,
} from "lucide-react";
import { CivicVoiceLogo } from "@/components/CivicVoiceLogo";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ThemeToggleButton2 } from "@/components/skiper/skiper4";
import { useAuth } from "@/context/AuthContext";
import type { CitizenUser } from "@/lib/api";
import { cn } from "@/lib/utils";

interface SignInLocationState {
  redirectTo?: string;
  prefill?: string;
  message?: string;
}

export default function SignInPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loginNew, loginExisting, logout } = useAuth();

  const locState = (location.state as SignInLocationState | null) ?? null;
  const redirectTo = locState?.redirectTo || "/dashboard";
  const prefill = locState?.prefill;
  const redirectMessage = locState?.message;

  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [loadingMode, setLoadingMode] = useState<"new" | "code" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [createdUser, setCreatedUser] = useState<CitizenUser | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleCreateCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError("Please enter your name (at least 2 characters).");
      return;
    }
    setError(null);
    setLoadingMode("new");
    try {
      const profile = await loginNew(name.trim(), city.trim());
      setCreatedUser(profile);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create citizen code.",
      );
    } finally {
      setLoadingMode(null);
    }
  };

  const handleLoginWithCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    if (!cleaned) {
      setError("Please enter your Citizen Code (for example: SHASH42).");
      return;
    }
    setError(null);
    setLoadingMode("code");
    try {
      await loginExisting(cleaned);
      navigate(redirectTo, {
        replace: true,
        state: prefill ? { prefill } : undefined,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Citizen code not found. Try creating a new one.",
      );
    } finally {
      setLoadingMode(null);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS context
    }
  };

  return (
    <div className="relative min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <div aria-hidden="true" className="paper-grain-overlay" />

      <header className="relative z-10 border-b border-[var(--rule)] py-4 md:py-5">
        <div className="civic-container flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[var(--text)] hover:text-[var(--accent)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-sm"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Home</span>
          </button>

          <CivicVoiceLogo size="sm" />

          <ThemeToggleButton2 className="size-11 p-2 shrink-0" />
        </div>
      </header>

      <main className="relative z-10 civic-container py-10 md:py-16 space-y-10">
        <section className="max-w-3xl">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--accent)]">
            Simple Citizen Login
          </p>
          <h1
            className="mt-3 font-display text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.04] tracking-[-0.03em] text-[var(--text)]"
            style={{ fontVariationSettings: '"opsz" 144, "wght" 450' }}
          >
            No passwords. Just your short code.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[var(--muted)] max-w-[58ch]">
            Enter your name to get a short Citizen Code (like{" "}
            <span className="font-mono font-semibold text-[var(--text)]">
              SHASH42
            </span>
            ), or sign back in anytime with your existing code to view every
            complaint you&apos;ve filed.
          </p>
        </section>

        {redirectMessage && !createdUser && (
          <div
            role="status"
            className="rounded-xl border border-[var(--accent)]/45 bg-[var(--tint)] px-4 py-3 text-sm font-medium text-[var(--text)]"
          >
            {redirectMessage}
          </div>
        )}

        {/* Newly generated code success panel */}
        {createdUser && (
          <section
            aria-live="polite"
            className="rounded-xl border border-[var(--accent)] bg-[var(--tint)] p-6 md:p-8"
          >
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--accent)]">
                  Your Citizen Code is Ready
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-display text-3xl sm:text-4xl font-semibold tracking-wider text-[var(--text)]">
                    {createdUser.user_code}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(createdUser.user_code)}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--rule-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy code</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-sm text-[var(--muted)]">
                  Welcome,{" "}
                  <strong className="text-[var(--text)]">
                    {createdUser.display_name}
                  </strong>
                  . Save this short code — you can use it anytime to reopen your
                  complaint dashboard.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <PrimaryButton
                  type="button"
                  onClick={() =>
                    navigate(redirectTo === "/dashboard" ? "/file" : redirectTo, {
                      state: prefill ? { prefill } : undefined,
                    })
                  }
                >
                  <span>
                    {prefill ? "Continue Filing Complaint" : "File a complaint"}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </PrimaryButton>
                <button
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[var(--rule-strong)] bg-[var(--surface)] px-5 py-2.5 text-sm font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                >
                  Open Dashboard
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Active session indicator if already logged in (and didn't just generate one) */}
        {user && !createdUser && (
          <section className="rounded-xl border border-[var(--rule-strong)] bg-[var(--surface)] p-5 md:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                Currently Signed In
              </p>
              <p className="mt-1 text-base font-medium text-[var(--text)]">
                {user.display_name}{" "}
                <span className="ml-1.5 inline-block rounded-full border border-[var(--accent)]/40 bg-[var(--tint)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--accent)]">
                  {user.user_code}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <PrimaryButton
                type="button"
                onClick={() => navigate("/dashboard")}
              >
                Go to Dashboard
              </PrimaryButton>
              <button
                type="button"
                onClick={logout}
                className="inline-flex min-h-11 items-center rounded-full border border-[var(--rule-strong)] px-4 py-2 text-sm text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                Switch account
              </button>
            </div>
          </section>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-[var(--accent)] bg-[var(--tint)] px-4 py-3 text-sm font-medium text-[var(--accent)]"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          {/* Card 1: Create new short code */}
          <section className="rounded-xl border border-[var(--rule-strong)] bg-[var(--surface)] p-6 md:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 text-xs font-medium uppercase tracking-[0.12em] text-[var(--accent)]">
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>New Citizen</span>
              </div>
              <h2 className="mt-3 font-display text-2xl font-medium text-[var(--text)]">
                Get your instant login code
              </h2>
              <p className="mt-1.5 text-sm text-[var(--muted)]">
                We&apos;ll pair a short version of your name with a number (e.g.{" "}
                <span className="font-mono text-[var(--text)]">PRIYA24</span>).
              </p>

              <form onSubmit={handleCreateCode} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="citizen-name"
                    className="block text-xs font-medium uppercase tracking-[0.1em] text-[var(--muted)] mb-1.5"
                  >
                    Your Name *
                  </label>
                  <input
                    id="citizen-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Shashank or Priya Sharma"
                    className="w-full rounded-lg border border-[var(--rule-strong)] bg-[var(--bg)] px-4 py-3 text-sm text-[var(--text)] placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="citizen-city"
                    className="block text-xs font-medium uppercase tracking-[0.1em] text-[var(--muted)] mb-1.5"
                  >
                    City / State (Optional)
                  </label>
                  <input
                    id="citizen-city"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Pune, Maharashtra"
                    className="w-full rounded-lg border border-[var(--rule-strong)] bg-[var(--bg)] px-4 py-3 text-sm text-[var(--text)] placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <PrimaryButton
                  type="submit"
                  disabled={loadingMode !== null}
                  className={cn(
                    "w-full",
                    loadingMode === "new" && "opacity-75 cursor-wait",
                  )}
                >
                  {loadingMode === "new" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Generating code...</span>
                    </>
                  ) : (
                    <span>Create &amp; Get My Code</span>
                  )}
                </PrimaryButton>
              </form>
            </div>
          </section>

          {/* Card 2: Sign in with existing code */}
          <section className="rounded-xl border border-[var(--rule-strong)] bg-[var(--surface)] p-6 md:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                <span>Returning Citizen</span>
              </div>
              <h2 className="mt-3 font-display text-2xl font-medium text-[var(--text)]">
                Sign in with your code
              </h2>
              <p className="mt-1.5 text-sm text-[var(--muted)]">
                Enter your short Citizen Code to access all previously filed
                complaints and full NLP routing results.
              </p>

              <form onSubmit={handleLoginWithCode} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="citizen-code"
                    className="block text-xs font-medium uppercase tracking-[0.1em] text-[var(--muted)] mb-1.5"
                  >
                    Citizen Code
                  </label>
                  <input
                    id="citizen-code"
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    placeholder="e.g., SHASH42"
                    className="w-full rounded-lg border border-[var(--rule-strong)] bg-[var(--bg)] px-4 py-3 font-mono text-base uppercase tracking-wider text-[var(--text)] placeholder:normal-case placeholder:font-sans placeholder:tracking-normal placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loadingMode !== null}
                  className={cn(
                    "w-full inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[var(--rule-strong)] bg-[var(--bg)] px-6 py-2.5 text-sm font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer",
                    loadingMode === "code" && "opacity-75 cursor-wait",
                  )}
                >
                  {loadingMode === "code" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <span>Sign in to Dashboard</span>
                  )}
                </button>
              </form>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
