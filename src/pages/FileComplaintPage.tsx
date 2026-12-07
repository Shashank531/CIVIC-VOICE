import { useEffect, useId, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  FileText,
  Hash,
  Landmark,
  LayoutDashboard,
  Loader2,
  LogIn,
  MapPin,
  RotateCcw,
} from "lucide-react";
import { CivicVoiceLogo } from "@/components/CivicVoiceLogo";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ThemeToggleButton2 } from "@/components/skiper/skiper4";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import {
  analyzeComplaint,
  checkBackendHealth,
  type AnalyzeResponse,
  type HealthResponse,
} from "@/lib/api";
import { cn } from "@/lib/utils";

const QUICK_EXAMPLES = [
  {
    label: "EPFO / PF Pending",
    text: "My PF withdrawal Form 19 has been pending since 3 months in Pune, Maharashtra. EPFO is not responding to my online grievance.",
  },
  {
    label: "Power Safety Hazard",
    text: "Loose high-voltage electricity wire hanging dangerously on main road in Lucknow for 10 days. Immediate safety risk.",
  },
  {
    label: "Hinglish Water Supply",
    text: "Yahan Patna mein water pipeline 2 weeks se broken hai aur drinking water supply band hai. Kripya jaldi repair karein.",
  },
  {
    label: "Railways Refund",
    text: "Train ticket refund not processed after cancellation on IRCTC for 45 days. No update from railway booking office.",
  },
  {
    label: "Passport Delay",
    text: "Passport application police verification has been pending for weeks in Bengaluru with no response from passport seva kendra.",
  },
  {
    label: "Income Tax Refund",
    text: "Income tax refund for assessment year 2025-26 has not been credited to my bank account despite processing 45 days ago.",
  },
];

interface FileLocationState {
  prefill?: string;
}

function getUrgencyBadgeClass(level: string, isDark: boolean): string {
  const norm = level.trim().toLowerCase();
  if (norm === "critical") {
    return isDark
      ? "border-[#FF4D5A]/45 bg-[#FF4D5A]/18 text-[#FFD5D8]"
      : "border-[#C20114]/35 bg-[#C20114]/12 text-[#8E010F]";
  }
  if (norm === "high") {
    return isDark
      ? "border-[#FB923C]/45 bg-[#FB923C]/18 text-[#FFEDD5]"
      : "border-[#EA580C]/35 bg-[#EA580C]/12 text-[#9A3412]";
  }
  if (norm === "medium") {
    return isDark
      ? "border-[#FACC15]/40 bg-[#FACC15]/16 text-[#FEF9C3]"
      : "border-[#CA8A04]/35 bg-[#EAB308]/16 text-[#854D0E]";
  }
  return isDark
    ? "border-[#34D399]/40 bg-[#34D399]/16 text-[#D1FAE5]"
    : "border-[#16A34A]/35 bg-[#16A34A]/12 text-[#166534]";
}

export default function FileComplaintPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isRestoring, refreshUser } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const textareaId = useId();
  const locationInputId = useId();
  const resultSectionRef = useRef<HTMLElement>(null);

  const initialText =
    (location.state as FileLocationState | null)?.prefill ?? "";

  const [complaintText, setComplaintText] = useState(initialText);
  const [cityHint, setCityHint] = useState("");
  const cityPrefilledRef = useRef(false);

  useEffect(() => {
    if (!cityPrefilledRef.current && user?.city) {
      setCityHint(user.city);
      cityPrefilledRef.current = true;
    }
  }, [user?.city]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<{
    result: AnalyzeResponse;
    submittedText: string;
  } | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    let cancelled = false;
    checkBackendHealth()
      .then((res) => {
        if (!cancelled) {
          setHealth(res);
          setHealthError(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHealth(null);
          setHealthError(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = complaintText.trim();
    if (raw.length < 10) {
      setError("Please describe your complaint in at least 10 characters.");
      return;
    }

    const locationAddon = cityHint.trim();
    const fullComplaint =
      locationAddon && !raw.toLowerCase().includes(locationAddon.toLowerCase())
        ? `${raw} Location: ${locationAddon}.`
        : raw;

    if (!user?.user_code) {
      navigate("/sign-in", {
        state: {
          redirectTo: "/file",
          prefill: fullComplaint,
          message: "Please sign in with your Citizen Code before filing a complaint.",
        },
        replace: true,
      });
      return;
    }

    setError(null);
    setIsLoading(true);
    try {
      const result = await analyzeComplaint(fullComplaint, user.user_code);
      await refreshUser();
      setAnalysisResult({ result, submittedText: fullComplaint });
      setTimeout(() => {
        resultSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 60);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong analyzing your complaint. Please check the backend server.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetForm = () => {
    setComplaintText("");
    setCityHint("");
    setAnalysisResult(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deptConfidencePct = analysisResult
    ? Math.round(analysisResult.result.department_confidence * 100)
    : 0;
  const urgencyScorePct = analysisResult
    ? Math.round(analysisResult.result.urgency_score * 100)
    : 0;

  if (isRestoring) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex items-center justify-center gap-3">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
        <span className="text-sm text-[var(--muted)]">
          Checking citizen session...
        </span>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/sign-in"
        state={{
          redirectTo: "/file",
          prefill: initialText || undefined,
          message:
            "Sign in with your Citizen Code (or create one in seconds) to file and save complaints.",
        }}
        replace
      />
    );
  }

  return (
    <div className="relative min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <div aria-hidden="true" className="paper-grain-overlay" />

      <header className="relative z-10 border-b border-[var(--rule)] py-4 md:py-5">
        <div className="civic-container flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text)] hover:text-[var(--accent)] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Home</span>
          </button>

          <CivicVoiceLogo size="sm" />

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rule-strong)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{user.user_code}</span>
              </Link>
            ) : (
              <Link
                to="/sign-in"
                state={{ redirectTo: "/file" }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rule-strong)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign in</span>
              </Link>
            )}
            <ThemeToggleButton2 className="size-9 p-1.5 shrink-0" />
          </div>
        </div>
      </header>

      <main className="relative z-10 civic-container py-10 md:py-14">
        <div className="max-w-4xl mx-auto space-y-8">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--accent)]">
              File &amp; Analyze Grievance
            </p>
            <h1
              className="mt-3 font-display text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.04] tracking-[-0.03em] text-[var(--text)]"
              style={{ fontVariationSettings: '"opsz" 144, "wght" 450' }}
            >
              Describe your issue. All models analyze it live.
            </h1>
            <p className="mt-3 text-base text-[var(--muted)] leading-relaxed max-w-[64ch]">
              Write in plain English or Hinglish. The backend runs preprocessing,
              TF-IDF + POS + NER + RFE feature extraction, all three trained ML
              classifiers, and extractive Citizens&apos; Charter policy
              summarization.
            </p>
          </div>

          {/* Live Backend + Models Status Strip */}
          <div className="rounded-xl border border-[var(--rule-strong)] bg-[var(--surface)] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <Activity
                className={cn(
                  "h-4 w-4 shrink-0",
                  healthError
                    ? "text-[var(--accent)]"
                    : "text-emerald-500",
                )}
                aria-hidden="true"
              />
              {health ? (
                <span className="text-[var(--text)] font-medium">
                  ML Backend Online ·{" "}
                  <span className="text-[var(--accent)]">
                    {health.departments_supported ?? 97} Departments
                  </span>{" "}
                  · Dept ({health.models?.department ?? "RandomForest"}) · Urgency (
                  {health.models?.urgency ?? "RandomForest"}) · Resolution (
                  {health.models?.resolution ?? "LogisticRegression"})
                </span>
              ) : healthError ? (
                <span className="text-[var(--accent)] font-medium">
                  Backend server offline on port 8000 — start uvicorn api.main:app
                </span>
              ) : (
                <span className="text-[var(--muted)]">
                  Checking ML backend connection...
                </span>
              )}
            </div>

            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 font-medium text-[var(--accent)] underline underline-offset-4"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Saving as {user.display_name} ({user.user_code})
                </span>
              </Link>
            ) : (
              <Link
                to="/sign-in"
                state={{ redirectTo: "/file" }}
                className="font-medium text-[var(--accent)] underline underline-offset-4"
              >
                Sign in with code to save history →
              </Link>
            )}
          </div>

          {/* Submission Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-[var(--rule-strong)] bg-[var(--surface)] p-6 md:p-8 space-y-6"
          >
            <div>
              <label
                htmlFor={textareaId}
                className="block text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)] mb-3"
              >
                Complaint Narrative *
              </label>
              <textarea
                id={textareaId}
                rows={5}
                value={complaintText}
                onChange={(e) => {
                  setComplaintText(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Write what happened, which service failed, how long it has been pending, and where..."
                className={cn(
                  "w-full resize-y border-y border-[var(--rule-strong)] bg-transparent py-2",
                  "font-display text-xl sm:text-2xl leading-[2.75rem] tracking-[-0.015em] text-[var(--text)]",
                  "placeholder:text-[var(--muted)]/65 focus:border-[var(--accent)] focus:outline-none",
                )}
              />
              <div className="mt-2 flex items-center justify-between text-xs text-[var(--muted)]">
                <span>{complaintText.trim().length} characters (min 10)</span>
                {complaintText.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setComplaintText("")}
                    className="underline underline-offset-4 hover:text-[var(--accent)] cursor-pointer"
                  >
                    Clear text
                  </button>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor={locationInputId}
                className="block text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)] mb-2"
              >
                City / State (Optional — auto-detected if mentioned above)
              </label>
              <input
                id={locationInputId}
                type="text"
                value={cityHint}
                onChange={(e) => setCityHint(e.target.value)}
                placeholder="e.g., Pune, Maharashtra or Lucknow, Uttar Pradesh"
                className="w-full sm:max-w-md rounded-lg border border-[var(--rule-strong)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                Quick Test Complaints (English &amp; Hinglish)
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_EXAMPLES.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setComplaintText(item.text);
                      setError(null);
                    }}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      complaintText.trim() === item.text
                        ? "border-[var(--accent)] bg-[var(--tint)] text-[var(--accent)]"
                        : "border-[var(--rule-strong)] bg-[var(--bg)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="text-sm font-medium text-[var(--accent)]"
              >
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <PrimaryButton
                type="submit"
                disabled={isLoading}
                className={cn(isLoading && "opacity-75 cursor-wait")}
              >
                {isLoading ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Running NLP &amp; ML Models...</span>
                  </>
                ) : (
                  <span>Analyze &amp; File Complaint</span>
                )}
              </PrimaryButton>

              {analysisResult && (
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--rule-strong)] px-4 py-2 text-sm text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </form>

          {/* Complete Multi-Model Analysis Results right on /file */}
          {analysisResult && (
            <section
              ref={resultSectionRef}
              aria-live="polite"
              aria-label="Live ML Analysis Results"
              className="rounded-xl border-2 border-[var(--accent)]/60 bg-[var(--surface)] p-6 md:p-8 space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--accent)]">
                    Live ML Analysis Result
                  </p>
                  <h2 className="mt-1 font-display text-2xl sm:text-3xl font-medium text-[var(--text)]">
                    Classification &amp; Policy Routing Complete
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {analysisResult.result.complaint_ref && (
                    <span className="rounded-full border border-[var(--accent)]/40 bg-[var(--tint)] px-3 py-1 font-mono text-xs font-semibold text-[var(--accent)]">
                      {analysisResult.result.complaint_ref} · Saved
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        analysisResult.result.complaint_ref
                          ? `/results?ref=${encodeURIComponent(analysisResult.result.complaint_ref)}`
                          : "/results",
                        {
                          state: {
                            result: analysisResult.result,
                            complaint: analysisResult.submittedText,
                          },
                        },
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rule-strong)] bg-[var(--bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    <span>Open Full Slip</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  {user && (
                    <Link
                      to="/dashboard"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-xs font-medium text-white hover:opacity-90"
                    >
                      <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Go to Dashboard</span>
                    </Link>
                  )}
                </div>
              </div>

              {/* 4 Model Output Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. Department Classifier */}
                <article className="rounded-lg border border-[var(--rule-strong)] bg-[var(--bg)] p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
                    <span>Routed Department</span>
                    <Landmark className="h-4 w-4 text-[var(--accent)]" />
                  </div>
                  <p className="mt-3 font-display text-xl sm:text-2xl font-medium text-[var(--text)]">
                    {analysisResult.result.department}
                  </p>
                  <div className="mt-4 space-y-1.5">
                    <div className="flex justify-between text-xs text-[var(--muted)]">
                      <span>Model Confidence</span>
                      <span className="font-mono font-semibold text-[var(--text)]">
                        {deptConfidencePct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--rule)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--accent)] transition-all duration-500"
                        style={{
                          width: `${Math.min(100, Math.max(8, deptConfidencePct))}%`,
                        }}
                      />
                    </div>
                  </div>
                </article>

                {/* 2. Urgency Classifier */}
                <article className="rounded-lg border border-[var(--rule-strong)] bg-[var(--bg)] p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
                    <span>Urgency Level</span>
                    <AlertTriangle className="h-4 w-4 text-[var(--accent)]" />
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full border px-3 py-1 text-sm font-semibold",
                        getUrgencyBadgeClass(
                          analysisResult.result.urgency_level,
                          isDark,
                        ),
                      )}
                    >
                      {analysisResult.result.urgency_level} Priority
                    </span>
                    <span className="font-mono text-sm text-[var(--muted)]">
                      {urgencyScorePct}% certainty
                    </span>
                  </div>
                  <p className="mt-4 text-xs text-[var(--muted)]">
                    Scored using TF-IDF n-grams, lexical urgency cues, POS ratios,
                    and entity signals.
                  </p>
                </article>

                {/* 3. Resolution Speed Classifier */}
                <article className="rounded-lg border border-[var(--rule-strong)] bg-[var(--bg)] p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
                    <span>Resolution Forecast</span>
                    <Clock className="h-4 w-4 text-[var(--muted)]" />
                  </div>
                  <p className="mt-3 font-display text-xl sm:text-2xl font-medium text-[var(--text)]">
                    {analysisResult.result.resolution_days_expected}
                  </p>
                  <p className="mt-3 text-xs text-[var(--muted)]">
                    Predicted speed bucket:{" "}
                    <strong className="text-[var(--text)]">
                      {analysisResult.result.resolution_prediction}
                    </strong>
                  </p>
                </article>

                {/* 4. Policy Summarizer */}
                <article className="rounded-lg border border-[var(--rule-strong)] bg-[var(--bg)] p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
                    <span>Government Policy Summary</span>
                    <FileText className="h-4 w-4 text-[var(--muted)]" />
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--text)]">
                    {analysisResult.result.policy_summary}
                  </p>
                </article>
              </div>

              {/* Entities + Pipeline Telemetry */}
              <div className="border-t border-[var(--rule)] pt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  {analysisResult.result.extracted_entities.location && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rule)] bg-[var(--bg)] px-3 py-1 text-xs">
                      <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" />
                      <span>
                        {analysisResult.result.extracted_entities.location}
                      </span>
                    </span>
                  )}
                  {(
                    analysisResult.result.extracted_entities.dates_mentioned ??
                    []
                  ).map((d, i) => (
                    <span
                      key={`${d}-${i}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rule)] bg-[var(--bg)] px-3 py-1 text-xs"
                    >
                      <Calendar className="h-3.5 w-3.5 text-[var(--muted)]" />
                      <span>{d}</span>
                    </span>
                  ))}
                  {(
                    analysisResult.result.extracted_entities.numeric_mentions ??
                    []
                  ).map((n, i) => (
                    <span
                      key={`${n}-${i}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rule)] bg-[var(--bg)] px-3 py-1 text-xs"
                    >
                      <Hash className="h-3.5 w-3.5 text-[var(--muted)]" />
                      <span>{n}</span>
                    </span>
                  ))}
                  {!analysisResult.result.extracted_entities.location &&
                    (analysisResult.result.extracted_entities.dates_mentioned
                      ?.length ?? 0) === 0 &&
                    (analysisResult.result.extracted_entities.numeric_mentions
                      ?.length ?? 0) === 0 && (
                      <span className="text-xs text-[var(--muted)]">
                        No location/date/numeric entities extracted.
                      </span>
                    )}
                </div>

                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--muted)]">
                  <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{analysisResult.result.features_used}</span>
                </span>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
