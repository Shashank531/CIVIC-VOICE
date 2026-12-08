import { useEffect, useState } from "react";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Hash,
  Landmark,
  LayoutDashboard,
  Loader2,
  MapPin,
  Printer,
  RotateCcw,
  Star,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { CivicVoiceLogo } from "@/components/CivicVoiceLogo";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ThemeToggleButton2 } from "@/components/skiper/skiper4";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import {
  getComplaintByRef,
  getDepartments,
  submitComplaintFeedback,
  type AnalyzeResponse,
  type ComplaintFeedback,
} from "@/lib/api";
import { cn } from "@/lib/utils";

interface ResultsLocationState {
  result?: AnalyzeResponse;
  complaint?: string;
}

function getUrgencyStyle(level: string, isDark: boolean) {
  const normalized = level.trim().toLowerCase();
  if (normalized === "critical") {
    return {
      card: isDark
        ? "border-[#FF4D5A]/45 bg-[#FF4D5A]/12"
        : "border-[#C20114]/35 bg-[#C20114]/8",
      value: isDark ? "text-[#FF6B77]" : "text-[#C20114]",
      badge: isDark
        ? "border-[#FF4D5A]/40 bg-[#FF4D5A]/20 text-[#FFD5D8]"
        : "border-[#C20114]/30 bg-[#C20114]/12 text-[#8E010F]",
    };
  }
  if (normalized === "high") {
    return {
      card: isDark
        ? "border-[#FB923C]/40 bg-[#FB923C]/12"
        : "border-[#EA580C]/35 bg-[#EA580C]/8",
      value: isDark ? "text-[#FDBA74]" : "text-[#C2410C]",
      badge: isDark
        ? "border-[#FB923C]/40 bg-[#FB923C]/18 text-[#FFEDD5]"
        : "border-[#EA580C]/30 bg-[#EA580C]/12 text-[#9A3412]",
    };
  }
  if (normalized === "medium") {
    return {
      card: isDark
        ? "border-[#FACC15]/35 bg-[#FACC15]/10"
        : "border-[#CA8A04]/35 bg-[#EAB308]/10",
      value: isDark ? "text-[#FDE047]" : "text-[#A16207]",
      badge: isDark
        ? "border-[#FACC15]/35 bg-[#FACC15]/16 text-[#FEF9C3]"
        : "border-[#CA8A04]/30 bg-[#EAB308]/16 text-[#854D0E]",
    };
  }
  return {
    card: isDark
      ? "border-[#34D399]/35 bg-[#34D399]/10"
      : "border-[#16A34A]/35 bg-[#16A34A]/8",
    value: isDark ? "text-[#6EE7B7]" : "text-[#15803D]",
    badge: isDark
      ? "border-[#34D399]/35 bg-[#34D399]/16 text-[#D1FAE5]"
      : "border-[#16A34A]/30 bg-[#16A34A]/12 text-[#166534]",
  };
}

export default function ResultsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { theme } = useTheme();
  const { user, isRestoring } = useAuth();
  const isDark = theme === "dark";

  const state = (location.state as ResultsLocationState | null) ?? null;
  const refParam = searchParams.get("ref");

  const [fetchedRecord, setFetchedRecord] = useState<{
    result: AnalyzeResponse;
    complaint: string;
    feedback: ComplaintFeedback | null;
  } | null>(null);
  const [loadingRef, setLoadingRef] = useState(
    Boolean(!state?.result && refParam),
  );
  const [refError, setRefError] = useState(false);

  // Feedback & Wrong-Department Correction State
  const [departmentsList, setDepartmentsList] = useState<string[]>([]);
  const [fbIsAccurate, setFbIsAccurate] = useState<boolean>(true);
  const [fbRating, setFbRating] = useState<number>(5);
  const [fbCorrectedDept, setFbCorrectedDept] = useState<string>("");
  const [fbComment, setFbComment] = useState<string>("");
  const [fbSaving, setFbSaving] = useState(false);
  const [fbSavedMessage, setFbSavedMessage] = useState<string | null>(null);
  const [fbError, setFbError] = useState<string | null>(null);

  const activeRef = state?.result?.complaint_ref ?? refParam ?? null;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (!refParam || !user?.user_code) return;
    if (state?.result && fetchedRecord?.feedback) return;
    let cancelled = false;
    if (!state?.result) {
      setLoadingRef(true);
    }
    setRefError(false);
    getComplaintByRef(refParam, user.user_code)
      .then((item) => {
        if (!cancelled) {
          setFetchedRecord({
            result: item.result,
            complaint: item.complaint_text,
            feedback: item.feedback ?? null,
          });
          if (item.feedback) {
            setFbIsAccurate(item.feedback.is_accurate);
            setFbRating(item.feedback.rating);
            setFbCorrectedDept(item.feedback.corrected_department || "");
            setFbComment(item.feedback.comment || "");
          }
        }
      })
      .catch(() => {
        if (!cancelled && !state?.result) setRefError(true);
      })
      .finally(() => {
        if (!cancelled) setLoadingRef(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refParam, state?.result, user?.user_code, fetchedRecord?.feedback]);

  useEffect(() => {
    if (fbIsAccurate || departmentsList.length > 0) return;
    getDepartments()
      .then(setDepartmentsList)
      .catch(() => {
        // Ignore; dropdown simply stays empty if offline
      });
  }, [fbIsAccurate, departmentsList.length]);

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
          redirectTo: refParam
            ? `/results?ref=${encodeURIComponent(refParam)}`
            : "/dashboard",
          message: "Please sign in with your Citizen Code to view complaint results.",
        }}
        replace
      />
    );
  }

  if (loadingRef) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex items-center justify-center gap-3">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
        <span className="text-sm text-[var(--muted)]">
          Loading complaint analysis...
        </span>
      </div>
    );
  }

  const resolved = state?.result && state?.complaint
    ? { result: state.result, complaint: state.complaint }
    : fetchedRecord;

  if (!resolved || refError) {
    return <Navigate to={user ? "/dashboard" : "/"} replace />;
  }

  const { result, complaint } = resolved;
  const urgencyStyle = getUrgencyStyle(result.urgency_level, isDark);

  const entities = result.extracted_entities ?? {
    location: null,
    dates_mentioned: [],
    numeric_mentions: [],
  };
  const hasEntities =
    Boolean(entities.location) ||
    entities.dates_mentioned.length > 0 ||
    entities.numeric_mentions.length > 0;

  const deptConfidencePct = Math.round(result.department_confidence * 100);
  const urgencyScorePct = Math.round(result.urgency_score * 100);
  const displayRef = result.complaint_ref ?? activeRef;

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayRef || !user?.user_code) return;
    if (!fbIsAccurate && !fbCorrectedDept) {
      setFbError("Please select the correct ministry/department below.");
      return;
    }
    setFbError(null);
    setFbSavedMessage(null);
    setFbSaving(true);
    try {
      const savedFb = await submitComplaintFeedback(displayRef, {
        user_code: user.user_code,
        is_accurate: fbIsAccurate,
        rating: fbRating,
        corrected_department: fbIsAccurate ? "" : fbCorrectedDept,
        comment: fbComment,
      });
      setFetchedRecord((prev) =>
        prev ? { ...prev, feedback: savedFb } : { result, complaint, feedback: savedFb },
      );
      setFbSavedMessage("Feedback saved to your record and feedback.csv.");
    } catch (err) {
      setFbError(err instanceof Error ? err.message : "Could not save feedback.");
    } finally {
      setFbSaving(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <div aria-hidden="true" className="paper-grain-overlay print:hidden" />

      {/* Minimal editorial header */}
      <header className="relative z-10 border-b border-[var(--rule)] py-4 md:py-5 print:hidden">
        <div className="civic-container flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(user ? "/dashboard" : "/")}
            aria-label={user ? "Back to dashboard" : "Back home"}
            className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[var(--text)] hover:text-[var(--accent)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-sm"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Back to Dashboard</span>
          </button>

          <CivicVoiceLogo size="sm" />

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print or save as PDF"
              className="inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-full border border-[var(--rule-strong)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Print / Save PDF</span>
            </button>
            <Link
              to="/dashboard"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--rule-strong)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{user.user_code}</span>
            </Link>
            <ThemeToggleButton2 className="size-11 p-2 shrink-0" />
          </div>
        </div>
      </header>

      {/* Print-only receipt letterhead */}
      <div className="hidden print:block civic-container pt-6 pb-4 border-b border-black/20">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-xl font-semibold">Civic Voice — Official Grievance Routing Slip</h2>
          {displayRef && <span className="font-mono text-xs">{displayRef}</span>}
        </div>
        <p className="mt-1 text-xs">
          Citizen: {user.display_name} ({user.user_code}){user.city ? ` · ${user.city}` : ""}
          {result.created_at ? ` · Filed: ${new Date(result.created_at).toLocaleString("en-IN")}` : ""}
        </p>
      </div>

      <main className="relative z-10 py-10 md:py-16">
        <div className="civic-container">
          <div className="civic-grid gap-y-10">
            <div className="col-span-4 md:col-start-2 md:col-span-10 space-y-10 md:space-y-12">
              {/* SECTION A — Header & Original Complaint */}
              <section aria-labelledby="results-heading" className="space-y-6">
                <h1
                  id="results-heading"
                  className="font-display text-[clamp(2.25rem,4.6vw,4rem)] leading-[1.04] tracking-[-0.03em] text-[var(--text)]"
                  style={{ fontVariationSettings: '"opsz" 144, "wght" 450' }}
                >
                  Your Complaint Analysis
                </h1>

                <div className="border border-[var(--rule-strong)] bg-[var(--surface)] px-5 py-4 sm:px-7 sm:py-5">
                  <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                    Submitted Complaint
                  </p>
                  <p
                    className="mt-2 font-display text-lg sm:text-xl leading-relaxed tracking-[-0.015em] text-[var(--text)]"
                    style={{ fontVariationSettings: '"opsz" 48, "wght" 430' }}
                  >
                    &ldquo;{complaint.trim()}&rdquo;
                  </p>
                </div>
              </section>

              {/* SECTION B — 2x2 Result Cards Grid */}
              <section
                aria-label="Classification results"
                className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6"
              >
                {/* Card 1 — Department */}
                <article className="flex flex-col justify-between border border-[var(--rule-strong)] bg-[var(--surface)] p-6 sm:p-7">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                      Routed To
                    </span>
                    <Landmark
                      className="h-4 w-4 text-[var(--muted)]"
                      aria-hidden="true"
                    />
                  </div>

                  <p
                    className="mt-5 font-display text-[clamp(1.5rem,2.6vw,2.15rem)] leading-[1.15] tracking-[-0.02em] text-[var(--text)]"
                    style={{ fontVariationSettings: '"opsz" 96, "wght" 460' }}
                  >
                    {result.department}
                  </p>

                  <div className="mt-6 pt-4 border-t border-[var(--rule)] flex items-center justify-between gap-3">
                    <span className="inline-flex items-center rounded-full border border-[var(--rule-strong)] bg-[var(--tint)] px-3 py-1 text-xs font-medium text-[var(--text)]">
                      {deptConfidencePct}% confidence
                    </span>
                  </div>
                </article>

                {/* Card 2 — Urgency Level */}
                <article
                  className={cn(
                    "flex flex-col justify-between border p-6 sm:p-7",
                    urgencyStyle.card,
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                      Urgency Level
                    </span>
                    <AlertTriangle
                      className={cn("h-4 w-4", urgencyStyle.value)}
                      aria-hidden="true"
                    />
                  </div>

                  <p
                    className={cn(
                      "mt-5 font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] tracking-[-0.02em]",
                      urgencyStyle.value,
                    )}
                    style={{ fontVariationSettings: '"opsz" 96, "wght" 480' }}
                  >
                    {result.urgency_level}
                  </p>

                  <div className="mt-6 pt-4 border-t border-[var(--rule)] flex items-center justify-between gap-3">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium",
                        urgencyStyle.badge,
                      )}
                    >
                      {urgencyScorePct}% urgency score
                    </span>
                  </div>
                </article>

                {/* Card 3 — Resolution Time */}
                <article className="flex flex-col justify-between border border-[var(--rule-strong)] bg-[var(--surface)] p-6 sm:p-7">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                      Expected Resolution
                    </span>
                    <Clock
                      className="h-4 w-4 text-[var(--muted)]"
                      aria-hidden="true"
                    />
                  </div>

                  <p
                    className="mt-5 font-display text-[clamp(1.5rem,2.6vw,2.25rem)] leading-[1.15] tracking-[-0.02em] text-[var(--text)]"
                    style={{ fontVariationSettings: '"opsz" 96, "wght" 460' }}
                  >
                    {result.resolution_days_expected}
                  </p>

                  <div className="mt-6 pt-4 border-t border-[var(--rule)] text-xs text-[var(--muted)]">
                    Resolution pace:{" "}
                    <strong className="font-medium text-[var(--text)]">
                      {result.resolution_prediction}
                    </strong>
                  </div>
                </article>

                {/* Card 4 — Policy Summary */}
                <article className="flex flex-col justify-between border border-[var(--rule-strong)] bg-[var(--surface)] p-6 sm:p-7">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                      What Government Policy Says
                    </span>
                    <FileText
                      className="h-4 w-4 text-[var(--muted)]"
                      aria-hidden="true"
                    />
                  </div>

                  <p className="mt-5 text-sm sm:text-[0.9375rem] leading-[1.65] text-[var(--text)]">
                    {result.policy_summary}
                  </p>
                </article>
              </section>

              {/* SECTION C — Extracted Entities */}
              {hasEntities && (
                <section
                  aria-labelledby="entities-heading"
                  className="border-t border-[var(--rule)] pt-7 space-y-3"
                >
                  <h2
                    id="entities-heading"
                    className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]"
                  >
                    Details Extracted From Your Complaint
                  </h2>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {entities.location && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rule)] bg-[var(--surface)] px-3 py-1 text-xs text-[var(--text)]">
                        <MapPin
                          className="h-3.5 w-3.5 text-[var(--accent)]"
                          aria-hidden="true"
                        />
                        <span>Location: {entities.location}</span>
                      </span>
                    )}

                    {entities.dates_mentioned.map((dateItem, idx) => (
                      <span
                        key={`${dateItem}-${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rule)] bg-[var(--surface)] px-3 py-1 text-xs text-[var(--text)]"
                      >
                        <Calendar
                          className="h-3.5 w-3.5 text-[var(--muted)]"
                          aria-hidden="true"
                        />
                        <span>{dateItem}</span>
                      </span>
                    ))}

                    {entities.numeric_mentions.map((numItem, idx) => (
                      <span
                        key={`${numItem}-${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rule)] bg-[var(--surface)] px-3 py-1 text-xs text-[var(--text)]"
                      >
                        <Hash
                          className="h-3.5 w-3.5 text-[var(--muted)]"
                          aria-hidden="true"
                        />
                        <span>{numItem}</span>
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {/* Citizen Feedback & Wrong-Department Correction */}
              {displayRef && (
                <section
                  aria-labelledby="feedback-heading"
                  className="rounded-xl border border-[var(--rule-strong)] bg-[var(--surface)] p-5 sm:p-7 space-y-5 print:hidden"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--accent)]">
                        Routing Feedback &amp; Correction
                      </p>
                      <h2
                        id="feedback-heading"
                        className="mt-1 font-display text-xl sm:text-2xl font-medium text-[var(--text)]"
                      >
                        Was this routed to the right ministry?
                      </h2>
                    </div>

                    {fetchedRecord?.feedback && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rule-strong)] bg-[var(--bg)] px-3 py-1 text-xs font-medium text-[var(--text)]">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>
                          Feedback logged ({fetchedRecord.feedback.rating}/5)
                        </span>
                      </span>
                    )}
                  </div>

                  <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setFbIsAccurate(true)}
                        className={cn(
                          "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-colors cursor-pointer",
                          fbIsAccurate
                            ? "border-[var(--accent)] bg-[var(--tint)] text-[var(--accent)]"
                            : "border-[var(--rule-strong)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--text)]",
                        )}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Accurate Routing</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFbIsAccurate(false)}
                        className={cn(
                          "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-colors cursor-pointer",
                          !fbIsAccurate
                            ? "border-[var(--accent)] bg-[var(--tint)] text-[var(--accent)]"
                            : "border-[var(--rule-strong)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--text)]",
                        )}
                      >
                        <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Wrong Department</span>
                      </button>

                      <div className="flex flex-col gap-1 sm:ml-auto sm:flex-row sm:items-center">
                        <span className="text-xs text-[var(--muted)] sm:mr-1.5">
                          Rating:
                        </span>
                        <div className="flex items-center">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setFbRating(star)}
                              aria-label={`Rate ${star} out of 5`}
                              aria-pressed={fbRating === star}
                              className="inline-flex h-11 w-11 items-center justify-center cursor-pointer"
                            >
                              <Star
                                className={cn(
                                  "h-4 w-4 transition-colors",
                                  star <= fbRating
                                    ? "fill-[var(--accent)] text-[var(--accent)]"
                                    : "text-[var(--muted)]/45",
                                )}
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {!fbIsAccurate && (
                      <div>
                        <label
                          htmlFor="corrected-dept"
                          className="block text-xs font-medium uppercase tracking-[0.1em] text-[var(--muted)] mb-1.5"
                        >
                          Select Correct Ministry / Department *
                        </label>
                        <select
                          id="corrected-dept"
                          value={fbCorrectedDept}
                          onChange={(e) => setFbCorrectedDept(e.target.value)}
                          className="w-full rounded-lg border border-[var(--rule-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                        >
                          <option value="">
                            -- Choose the right department (97 supported) --
                          </option>
                          {departmentsList.map((dept) => (
                            <option key={dept} value={dept}>
                              {dept}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="fb-comment"
                        className="block text-xs font-medium uppercase tracking-[0.1em] text-[var(--muted)] mb-1.5"
                      >
                        Optional Note
                      </label>
                      <input
                        id="fb-comment"
                        type="text"
                        value={fbComment}
                        onChange={(e) => setFbComment(e.target.value)}
                        placeholder="Share why this classification helped or what should change..."
                        className="min-h-11 w-full rounded-lg border border-[var(--rule-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>

                    {fbError && (
                      <p role="alert" className="text-xs font-medium text-[var(--accent)]">
                        {fbError}
                      </p>
                    )}
                    {fbSavedMessage && (
                      <p role="status" className="text-xs font-medium text-emerald-500">
                        {fbSavedMessage}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={fbSaving}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--rule-strong)] bg-[var(--bg)] px-5 py-2 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                    >
                      {fbSaving ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Saving feedback...</span>
                        </>
                      ) : (
                        <span>
                          {fetchedRecord?.feedback ? "Update Feedback" : "Submit Feedback"}
                        </span>
                      )}
                    </button>
                  </form>
                </section>
              )}

              {/* SECTION D — Footer row */}
              <footer className="border-t border-[var(--rule)] pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
                <div className="flex flex-wrap items-center gap-3">
                  <PrimaryButton
                    type="button"
                    onClick={() => navigate("/file")}
                    className="w-full sm:w-auto"
                  >
                    File Another Complaint
                  </PrimaryButton>
                  <button
                    type="button"
                    onClick={() =>
                      navigate("/file", { state: { prefill: complaint } })
                    }
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--rule-strong)] bg-[var(--surface)] px-5 py-2.5 text-sm font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Edit &amp; Re-analyze</span>
                  </button>
                </div>

                <p className="text-[11px] font-mono text-[var(--muted)]/85 sm:text-right">
                  {result.features_used}
                </p>
              </footer>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
