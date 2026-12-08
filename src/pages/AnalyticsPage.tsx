import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Box,
  RotateCw,
  Table2,
} from "lucide-react";
import { GitHubIcon } from "@/components/GitHubIcon";
import { CivicVoiceLogo } from "@/components/CivicVoiceLogo";
import { PrimaryButton } from "@/components/PrimaryButton";
import { ThemeToggleButton2 } from "@/components/skiper/skiper4";
import {
  WebGLErrorBoundary,
  detectWebGLSupport,
} from "@/components/three/WebGLErrorBoundary";
import {
  CORPUS_COMPOSITION_MODES,
  FEATURE_ENGINEERING_STUDIES,
  LIVE_500_BENCHMARK_SUMMARY,
  LIVE_500_SAMPLES,
  NLP_TECHNIQUE_BENCHMARKS,
  PIPELINE_ACCURACY_BENCHMARKS,
  RESOLUTION_DISTRIBUTION,
  TEST_SUITE_CATEGORIES,
  URGENCY_CLASS_METRICS,
  URGENCY_DISTRIBUTION,
  VALIDATION_PROGRESSION,
  type BenchmarkEntry,
  type SliceItem,
} from "@/data/analyticsData";
import { useTheme } from "@/context/ThemeContext";
import { usePrefersReducedMotion } from "@/hooks/useMediaPreferences";
import { cn } from "@/lib/utils";

const ModelBenchmarks3D = lazy(() =>
  import("@/components/three/ModelBenchmarks3D").then((m) => ({
    default: m.ModelBenchmarks3D,
  })),
);

type StageTab = "accuracy" | "features" | "validation";
type CorpusMode = keyof typeof CORPUS_COMPOSITION_MODES;
type UrgencyMetricMode = "all" | "precision" | "recall" | "f1";

function InteractiveDonutChart({
  title,
  centerValue,
  centerLabel,
  slices,
  isDark,
}: {
  title: string;
  centerValue: string;
  centerLabel: string;
  slices: readonly SliceItem[];
  isDark: boolean;
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    const total = slices.reduce((acc, s) => acc + s.count, 0) || 1;
    let cumulative = 0;
    return slices.map((slice, idx) => {
      const fraction = slice.count / total;
      const dashLength = fraction * circumference;
      const offset = -cumulative * circumference;
      cumulative += fraction;
      return { slice, idx, dashLength, offset };
    });
  }, [slices, circumference]);

  const focused = activeIdx !== null ? slices[activeIdx] : null;

  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--rule)] bg-[var(--surface)] p-5">
      <div>
        <h3 className="font-display text-lg font-medium tracking-[-0.015em] text-[var(--text)]">
          {title}
        </h3>

        <div className="mt-5 flex flex-col items-center gap-5">
          <div className="relative h-40 w-40 shrink-0">
            <svg
              viewBox="0 0 156 156"
              className="h-full w-full -rotate-90"
              role="img"
              aria-label={title}
            >
              <circle
                cx="78"
                cy="78"
                r={radius}
                fill="none"
                stroke="var(--rule)"
                strokeWidth="22"
              />
              {segments.map(({ slice, idx, dashLength, offset }) => {
                const isActive = activeIdx === idx;
                const strokeColor = isDark ? slice.colorDark : slice.colorLight;
                return (
                  <circle
                    key={slice.label}
                    cx="78"
                    cy="78"
                    r={radius}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isActive ? 26 : 22}
                    strokeDasharray={`${dashLength} ${circumference}`}
                    strokeDashoffset={offset}
                    opacity={activeIdx === null || isActive ? 1 : 0.42}
                    className="cursor-pointer transition-all duration-200"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onMouseLeave={() => setActiveIdx(null)}
                    onClick={() =>
                      setActiveIdx((prev) => (prev === idx ? null : idx))
                    }
                  />
                );
              })}
            </svg>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-5">
              <span className="font-display text-lg font-medium tabular-nums text-[var(--text)]">
                {focused
                  ? `${focused.percentage.toFixed(1)}%`
                  : centerValue}
              </span>
              <span className="mt-0.5 max-w-[76px] text-[10px] leading-tight text-[var(--muted)]">
                {focused ? focused.label : centerLabel}
              </span>
            </div>
          </div>

          <ul className="w-full min-w-0 space-y-2 text-xs">
            {slices.map((slice, idx) => {
              const dotColor = isDark ? slice.colorDark : slice.colorLight;
              const isActive = activeIdx === idx;
              return (
                <li key={slice.label} className="min-w-0">
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onMouseLeave={() => setActiveIdx(null)}
                    onClick={() =>
                      setActiveIdx((prev) => (prev === idx ? null : idx))
                    }
                    className={cn(
                      "flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left transition-colors cursor-pointer",
                      isActive
                        ? "bg-[var(--tint)]/45 text-[var(--text)]"
                        : "hover:bg-[var(--bg)] text-[var(--text)]",
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0 flex-1">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: dotColor }}
                        aria-hidden="true"
                      />
                      <span className="truncate font-medium">
                        {slice.label}
                      </span>
                    </span>
                    <span className="tabular-nums text-[var(--muted)] shrink-0 whitespace-nowrap">
                      {slice.count.toLocaleString()} ({slice.percentage}%)
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <p className="mt-4 border-t border-[var(--rule)] pt-3 text-xs leading-relaxed text-[var(--muted)]">
        {focused
          ? focused.note
          : "Hover or tap any segment to inspect exact counts and criteria."}
      </p>
    </article>
  );
}

export default function AnalyticsPage() {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const reducedMotion = usePrefersReducedMotion();
  const [webglOk, setWebglOk] = useState(detectWebGLSupport);

  const [stageTab, setStageTab] = useState<StageTab>("accuracy");
  const [viewMode, setViewMode] = useState<"3d" | "table">("3d");
  const [autoRotate, setAutoRotate] = useState(true);
  const [corpusMode, setCorpusMode] = useState<CorpusMode>("origin");
  const [urgencyMetricMode, setUrgencyMetricMode] =
    useState<UrgencyMetricMode>("all");
  const [hoveredFeatureIdx, setHoveredFeatureIdx] = useState<number | null>(
    null,
  );
  const [sampleFilter, setSampleFilter] = useState<"all" | "pass" | "miss">(
    "all",
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const stageEntries = useMemo<BenchmarkEntry[]>(() => {
    if (stageTab === "features") return NLP_TECHNIQUE_BENCHMARKS;
    if (stageTab === "validation") return VALIDATION_PROGRESSION;
    return PIPELINE_ACCURACY_BENCHMARKS;
  }, [stageTab]);

  const stageCaption = useMemo(() => {
    if (stageTab === "features") {
      return "How NLP preprocessing & feature selection preserve 98.40% accuracy with 10x fewer features";
    }
    if (stageTab === "validation") {
      return "Real-world unseen accuracy, 500-query live stability & zero-overlap stress tests";
    }
    return "Comparing model accuracy (%) across Dept RF-40, Urgency, Resolution & 500-query live tests";
  }, [stageTab]);

  const [selectedEntryId, setSelectedEntryId] = useState<string>(
    PIPELINE_ACCURACY_BENCHMARKS[0].id,
  );

  useEffect(() => {
    const highlighted =
      stageEntries.find((e) => e.accent) ?? stageEntries[0];
    if (highlighted) setSelectedEntryId(highlighted.id);
  }, [stageEntries]);

  const selectedEntry =
    stageEntries.find((e) => e.id === selectedEntryId) ?? stageEntries[0];

  const activeCorpus = CORPUS_COMPOSITION_MODES[corpusMode];
  const show3DStage = webglOk && viewMode === "3d";

  return (
    <div className="relative min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <div aria-hidden="true" className="paper-grain-overlay" />

      <header className="sticky top-0 z-20 border-b border-[var(--rule)] bg-[var(--bg)]/94 backdrop-blur-xs">
        <div className="civic-container flex min-h-16 flex-wrap items-center justify-between gap-2 py-2 md:h-[72px] md:py-0">
          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              to="/"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--text)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Home</span>
            </Link>
            <span className="h-4 w-px bg-[var(--rule)]" aria-hidden="true" />
            <CivicVoiceLogo size="sm" />
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <a
              href="https://github.com/Shashank531/CIVIC-VOICE"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open GitHub repository"
              className="inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-full border border-[var(--rule-strong)] px-3 text-xs font-medium text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <GitHubIcon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">GitHub</span>
            </a>
            <ThemeToggleButton2 className="size-11 p-2 shrink-0" />
            <PrimaryButton
              onClick={() => navigate("/file")}
              className="px-3.5 sm:px-4 py-2 min-h-11 text-xs sm:text-sm"
            >
              File a complaint
            </PrimaryButton>
          </div>
        </div>
      </header>

      <main className="relative z-10 civic-container py-10 md:py-14 space-y-12">
        {/* Page Heading */}
        <section className="max-w-3xl space-y-3">
          <h1
            className="font-display text-[clamp(2.25rem,4.5vw,3.75rem)] leading-[1.04] tracking-[-0.03em] text-[var(--text)]"
            style={{ fontVariationSettings: '"opsz" 144, "wght" 460' }}
          >
            Training, Testing &amp;{" "}
            <em className="italic font-normal text-[var(--accent)]">
              Benchmark Analytics
            </em>
          </h1>
          <p className="text-sm sm:text-base leading-relaxed text-[var(--muted)]">
            Verified numbers from our CPGRAMS + synthetic dataset (
            <strong className="font-medium text-[var(--text)]">31,500</strong>{" "}
            rows across{" "}
            <strong className="font-medium text-[var(--text)]">97</strong>{" "}
            central ministries), NLP feature-engineering experiments, no-leak
            holdout tests, and our{" "}
            <strong className="font-medium text-[var(--text)]">500</strong>
            -statement live API audit.
          </p>
        </section>

        {/* Key Numbers Strip */}
        <section aria-label="Verified Summary Metrics">
          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              {
                label: "Dept RF-40 (80/20)",
                val: "98.40%",
                sub: "n_test = 6,300 · 11.96 MB",
              },
              {
                label: "No-Leak Original GRV",
                val: "98.18%",
                sub: "n = 880 unseen real texts",
              },
              {
                label: "Urgency RF-30 (depth 10)",
                val: "83.40%",
                sub: "0.51 MB + emergency override",
              },
              {
                label: "Dataset & Crash Count",
                val: "31,500",
                sub: "97 departments · 0 API crashes",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-[var(--rule)] bg-[var(--surface)] p-4 sm:p-5"
              >
                <dt className="text-xs font-medium text-[var(--muted)]">
                  {item.label}
                </dt>
                <dd className="mt-1.5 font-display text-2xl sm:text-3xl font-medium tabular-nums text-[var(--text)]">
                  {item.val}
                </dd>
                <p className="mt-1 text-xs text-[var(--muted)]">{item.sub}</p>
              </div>
            ))}
          </dl>
        </section>

        {/* Interactive 3D Bar Chart Stage */}
        <section
          aria-labelledby="stage-3d-heading"
          className="rounded-2xl border border-[var(--rule)] bg-[var(--surface)] p-5 sm:p-7 space-y-5"
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2
                id="stage-3d-heading"
                className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[var(--text)]"
              >
                Interactive 3D Benchmark Explorer
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">
                Switch datasets, drag to orbit in 3D, or click any column to
                inspect exact parameters and test counts.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ["accuracy", "Model Accuracy (%)"],
                  ["features", "NLP Techniques (%)"],
                  ["validation", "Real-World & 500-Audit (%)"],
                ] as const
              ).map(([tabId, tabLabel]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setStageTab(tabId)}
                  className={cn(
                    "min-h-11 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                    stageTab === tabId
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                      : "border-[var(--rule-strong)] bg-[var(--bg)] text-[var(--text)] hover:border-[var(--accent)]",
                  )}
                >
                  {tabLabel}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setAutoRotate((r) => !r)}
                disabled={!show3DStage}
                className={cn(
                  "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--rule-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text)] transition-colors cursor-pointer disabled:opacity-40",
                  autoRotate && show3DStage && "border-[var(--accent)] text-[var(--accent)]",
                )}
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Orbit</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setViewMode((v) => (v === "3d" ? "table" : "3d"))
                }
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--rule-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] cursor-pointer"
              >
                {show3DStage ? (
                  <>
                    <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>2D Table</span>
                  </>
                ) : (
                  <>
                    <Box className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>3D View</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {show3DStage ? (
            <WebGLErrorBoundary onError={() => setWebglOk(false)}>
              <Suspense
                fallback={
                  <div className="flex h-[340px] items-center justify-center rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm text-[var(--muted)]">
                    Loading interactive 3D benchmark stage...
                  </div>
                }
              >
                <ModelBenchmarks3D
                  entries={stageEntries}
                  selectedId={selectedEntry.id}
                  onSelect={(entry) => setSelectedEntryId(entry.id)}
                  isDark={isDark}
                  autoRotate={autoRotate}
                  reducedMotion={reducedMotion}
                  storyCaption={stageCaption}
                />
              </Suspense>
            </WebGLErrorBoundary>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[var(--rule)]">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-[var(--rule)] bg-[var(--bg)] text-[var(--muted)]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Benchmark</th>
                    <th className="px-4 py-2.5 font-medium">Value</th>
                    <th className="px-4 py-2.5 font-medium">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--rule)]">
                  {stageEntries.map((entry) => (
                    <tr
                      key={entry.id}
                      onClick={() => setSelectedEntryId(entry.id)}
                      className={cn(
                        "cursor-pointer transition-colors",
                        entry.id === selectedEntry.id
                          ? "bg-[var(--tint)]/35"
                          : "hover:bg-[var(--bg)]",
                      )}
                    >
                      <td className="px-4 py-2.5 font-medium text-[var(--text)]">
                        {entry.label}
                      </td>
                      <td className="px-4 py-2.5 font-display text-base tabular-nums text-[var(--accent)]">
                        {entry.value.toFixed(2)} {entry.unit}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--muted)]">
                        {entry.subtext}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Accessible bar selector pills */}
          <div className="flex flex-wrap gap-2">
            {stageEntries.map((entry) => {
              const active = entry.id === selectedEntry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSelectedEntryId(entry.id)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition-colors cursor-pointer",
                    active
                      ? "border-[var(--accent)] bg-[var(--tint)]/45 text-[var(--text)] font-medium"
                      : "border-[var(--rule)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--text)]",
                  )}
                >
                  <span>{entry.shortLabel}</span>
                  <span className="tabular-nums text-[var(--accent)]">
                    {entry.value.toFixed(entry.unit === "%" ? 2 : 1)}
                    {entry.unit === "%" ? "%" : "MB"}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Three Interactive Donut Charts */}
        <section aria-labelledby="donuts-heading" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2
                id="donuts-heading"
                className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[var(--text)]"
              >
                Dataset &amp; Benchmark Breakdown
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">
                Explore urgency &amp; turnaround label distributions across 31,500
                complaints alongside corpus sources and 500-query live results.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["origin", "Corpus Origin"],
                  ["split", "Train/Test Split"],
                  ["bench500", "500-Query Audit"],
                ] as const
              ).map(([modeKey, label]) => (
                <button
                  key={modeKey}
                  type="button"
                  onClick={() => setCorpusMode(modeKey)}
                  className={cn(
                    "min-h-11 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                    corpusMode === modeKey
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                      : "border-[var(--rule-strong)] text-[var(--text)] hover:border-[var(--accent)]",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <InteractiveDonutChart
              title="Urgency Label Distribution"
              centerValue="31,500"
              centerLabel="rows · 4 classes"
              slices={URGENCY_DISTRIBUTION}
              isDark={isDark}
            />
            <InteractiveDonutChart
              title="Resolution Window Labels"
              centerValue="31,500"
              centerLabel="rows · 3 paces"
              slices={RESOLUTION_DISTRIBUTION}
              isDark={isDark}
            />
            <InteractiveDonutChart
              title={activeCorpus.title}
              centerValue={activeCorpus.centerBig}
              centerLabel={activeCorpus.centerSub}
              slices={activeCorpus.slices}
              isDark={isDark}
            />
          </div>
        </section>

        {/* Feature Engineering Bars & Urgency Per-Class Grouped Bar Chart */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Feature Engineering & Normalization Horizontal Bar Chart */}
          <article className="rounded-xl border border-[var(--rule)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="font-display text-xl font-medium tracking-[-0.02em] text-[var(--text)]">
                Feature Engineering &amp; Normalization Study
              </h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Evaluated on the exact 25,200 train / 6,300 test split (
                <code className="text-[var(--text)]">
                  models/training_summary.txt
                </code>
                ).
              </p>
            </div>

            <div className="space-y-3 pt-1">
              {FEATURE_ENGINEERING_STUDIES.map((row, idx) => {
                const highlighted = hoveredFeatureIdx === idx;
                return (
                  <div
                    key={row.label}
                    onMouseEnter={() => setHoveredFeatureIdx(idx)}
                    onMouseLeave={() => setHoveredFeatureIdx(null)}
                    className="space-y-1.5"
                  >
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-medium text-[var(--text)]">
                        {row.label}
                      </span>
                      <span className="tabular-nums text-[var(--muted)]">
                        <strong className="text-[var(--text)] font-medium">
                          {row.value.toFixed(2)}%
                        </strong>{" "}
                        · {row.note}
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--bg)] border border-[var(--rule)]">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-300",
                          row.label.includes("RF-40") ||
                            row.label.includes("Lemmatization") ||
                            highlighted
                            ? "bg-[var(--accent)]"
                            : "bg-[var(--text)]/75",
                        )}
                        style={{ width: `${row.value}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </article>

          {/* Urgency Per-Class Precision / Recall / F1 Grouped Bar Chart */}
          <article className="rounded-xl border border-[var(--rule)] bg-[var(--surface)] p-5 sm:p-6 flex flex-col justify-between space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-medium tracking-[-0.02em] text-[var(--text)]">
                  Urgency Classifier Per-Class Metrics
                </h2>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  RF (30 trees, depth 10) on n = 6,300 · Emergency overrides lift
                  Critical recall on live text.
                </p>
              </div>

              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ["all", "All"],
                    ["precision", "Prec"],
                    ["recall", "Recall"],
                    ["f1", "F1"],
                  ] as const
                ).map(([modeKey, label]) => (
                  <button
                    key={modeKey}
                    type="button"
                    onClick={() => setUrgencyMetricMode(modeKey)}
                    className={cn(
                      "min-h-11 rounded-full border px-2.5 py-0.5 text-[11px] font-medium cursor-pointer transition-colors",
                      urgencyMetricMode === modeKey
                        ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                        : "border-[var(--rule-strong)] text-[var(--muted)] hover:text-[var(--text)]",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3 items-end h-52 pt-4 pb-2 border-b border-[var(--rule)]">
              {URGENCY_CLASS_METRICS.map((cls) => {
                const bars = [
                  {
                    key: "precision",
                    label: "P",
                    val: cls.precision,
                    color: "bg-[var(--text)]",
                  },
                  {
                    key: "recall",
                    label: "R",
                    val: cls.recall,
                    color: "bg-[var(--accent)]",
                  },
                  {
                    key: "f1",
                    label: "F1",
                    val: cls.f1,
                    color: "bg-[var(--muted)]",
                  },
                ].filter(
                  (b) =>
                    urgencyMetricMode === "all" ||
                    b.key === urgencyMetricMode,
                );

                return (
                  <div
                    key={cls.label}
                    className="flex h-full flex-col items-center justify-end gap-2"
                  >
                    <div className="flex h-40 w-full items-end justify-center gap-1.5">
                      {bars.map((bar) => (
                        <div
                          key={bar.key}
                          className="flex h-full flex-col items-center justify-end"
                        >
                          <span className="mb-1 text-[10px] tabular-nums text-[var(--muted)]">
                            {bar.val}
                          </span>
                          <div
                            className={cn(
                              "w-3.5 sm:w-5 rounded-t transition-all duration-300",
                              bar.color,
                            )}
                            style={{ height: `${Math.max(6, bar.val * 1.15)}px` }}
                            title={`${cls.label} ${bar.label}: ${bar.val}%`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-4 gap-3 text-center text-xs">
              {URGENCY_CLASS_METRICS.map((cls) => (
                <div key={cls.label}>
                  <p className="font-medium text-[var(--text)]">{cls.label}</p>
                  <p className="text-[11px] tabular-nums text-[var(--muted)]">
                    n = {cls.support}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[11px] text-[var(--muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[var(--text)]" />
                Precision
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[var(--accent)]" />
                Recall
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[var(--muted)]" />
                F1-Score
              </span>
            </div>
          </article>
        </section>

        {/* 500-Statement Live Benchmark Scorecard & Expected vs Got Inspector */}
        <section
          aria-labelledby="bench500-heading"
          className="rounded-2xl border border-[var(--rule)] bg-[var(--surface)] p-5 sm:p-7 space-y-5"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
            <div>
              <h2
                id="bench500-heading"
                className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[var(--text)]"
              >
                Final 500-Statement Live API Benchmark
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">
                Executed via{" "}
                <code className="text-[var(--text)]">tests/test_500.py</code>{" "}
                against live FastAPI{" "}
                <code className="text-[var(--text)]">POST /analyze</code> (250
                unseen GRV + 150 unique SYN + 97 OOD probes + 3 context/override
                checks).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center rounded-full border border-[#16A34A]/40 bg-[#16A34A]/12 px-3 py-1 font-medium tabular-nums text-[#166534] dark:border-[#34D399]/40 dark:bg-[#34D399]/14 dark:text-[#D1FAE5]">
                {LIVE_500_BENCHMARK_SUMMARY.httpOk}/{LIVE_500_BENCHMARK_SUMMARY.total} HTTP 200 ·{" "}
                {LIVE_500_BENCHMARK_SUMMARY.crashes} Crashes
              </span>
              <span className="inline-flex items-center rounded-full border border-[var(--rule)] bg-[var(--bg)] px-3 py-1 font-medium tabular-nums text-[var(--text)]">
                avg {LIVE_500_BENCHMARK_SUMMARY.avgLatencyMs} ms · p95{" "}
                {LIVE_500_BENCHMARK_SUMMARY.p95LatencyMs} ms
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5 sm:p-4">
              <p className="text-xs text-[var(--muted)]">Overall Dept Match</p>
              <p className="mt-1 font-display text-2xl font-medium tabular-nums text-[var(--accent)]">
                {LIVE_500_BENCHMARK_SUMMARY.overallPct.toFixed(2)}%
              </p>
              <p className="mt-0.5 text-[11px] tabular-nums text-[var(--muted)]">
                {LIVE_500_BENCHMARK_SUMMARY.overallHits} /{" "}
                {LIVE_500_BENCHMARK_SUMMARY.total} · Weighted F1{" "}
                {LIVE_500_BENCHMARK_SUMMARY.weightedF1.toFixed(4)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5 sm:p-4">
              <p className="text-xs text-[var(--muted)]">Unseen Natural GRV</p>
              <p className="mt-1 font-display text-2xl font-medium tabular-nums text-[var(--text)]">
                96.80%
              </p>
              <p className="mt-0.5 text-[11px] tabular-nums text-[var(--muted)]">
                242 / 250 held-out citizen texts
              </p>
            </div>
            <div className="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5 sm:p-4">
              <p className="text-xs text-[var(--muted)]">Unseen Unique SYN</p>
              <p className="mt-1 font-display text-2xl font-medium tabular-nums text-[var(--text)]">
                96.00%
              </p>
              <p className="mt-0.5 text-[11px] tabular-nums text-[var(--muted)]">
                144 / 150 unique ministry texts
              </p>
            </div>
            <div className="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5 sm:p-4">
              <p className="text-xs text-[var(--muted)]">Urgency Match Rate</p>
              <p className="mt-1 font-display text-2xl font-medium tabular-nums text-[var(--text)]">
                71.89%
              </p>
              <p className="mt-0.5 text-[11px] tabular-nums text-[var(--muted)]">
                289 / 402 labeled + 1/1 AMRUT 2.0
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {LIVE_500_BENCHMARK_SUMMARY.slices.map((slice) => (
              <div
                key={slice.label}
                className="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 sm:px-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm">
                  <span className="font-medium text-[var(--text)]">
                    {slice.label}
                  </span>
                  <span className="tabular-nums font-medium text-[var(--accent)]">
                    {slice.hits}/{slice.total} ({slice.pct.toFixed(2)}%)
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--rule)]/55">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                    style={{ width: `${Math.min(100, slice.pct)}%` }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-[var(--muted)]">
                  {slice.note}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-medium text-[var(--text)]">
                Verified Expected vs Predicted Output Samples
              </h3>
              <div className="flex items-center gap-1.5 text-xs">
                {(
                  [
                    ["all", "All Samples"],
                    ["pass", "Matched"],
                    ["miss", "Missed"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSampleFilter(key)}
                    className={cn(
                      "rounded-full border px-3 py-1 transition-colors",
                      sampleFilter === key
                        ? "border-[var(--accent)] bg-[var(--accent)]/12 text-[var(--accent)] font-medium"
                        : "border-[var(--rule)] text-[var(--muted)] hover:text-[var(--text)]",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[var(--rule)]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--rule)] bg-[var(--bg)] text-[var(--muted)]">
                  <tr>
                    <th className="px-3 py-2.5 font-medium">ID</th>
                    <th className="px-3 py-2.5 font-medium">Slice</th>
                    <th className="px-3 py-2.5 font-medium">Expected Dept</th>
                    <th className="px-3 py-2.5 font-medium">Got Output (Conf)</th>
                    <th className="px-3 py-2.5 font-medium">Urgency Exp/Got</th>
                    <th className="px-3 py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--rule)]">
                  {LIVE_500_SAMPLES.filter((row) =>
                    sampleFilter === "all"
                      ? true
                      : sampleFilter === "pass"
                        ? row.passed
                        : !row.passed,
                  ).map((row) => (
                    <tr key={row.id} className="hover:bg-[var(--bg)]/60">
                      <td className="px-3 py-2.5 tabular-nums font-medium text-[var(--text)]">
                        {row.id}
                      </td>
                      <td className="px-3 py-2.5 text-[var(--muted)]">
                        {row.slice}
                      </td>
                      <td className="px-3 py-2.5 text-[var(--text)]">
                        {row.expected}
                      </td>
                      <td className="px-3 py-2.5 text-[var(--muted)]">
                        <span className="text-[var(--text)]">{row.got}</span>{" "}
                        <span className="tabular-nums">
                          ({row.confidence.toFixed(2)})
                        </span>
                      </td>
                      <td className="px-3 py-2.5 tabular-nums text-[var(--muted)]">
                        {row.urgencyExp} / {row.urgencyGot}
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium",
                            row.passed
                              ? "bg-[#16A34A]/14 text-[#166534] dark:bg-[#34D399]/16 dark:text-[#D1FAE5]"
                              : "bg-[var(--accent)]/14 text-[var(--accent)]",
                          )}
                        >
                          {row.passed ? "PASS" : "MISS"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Phase 8 End-to-End Test Results Table */}
        <section
          aria-labelledby="phase8-heading"
          className="rounded-2xl border border-[var(--rule)] bg-[var(--surface)] p-5 sm:p-7 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2
                id="phase8-heading"
                className="font-display text-2xl font-medium tracking-[-0.02em] text-[var(--text)]"
              >
                End-to-End API Verification (152 Total Cases)
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">
                Executed against live FastAPI{" "}
                <code className="text-[var(--text)]">POST /analyze</code> (
                <code className="text-[var(--text)]">
                  tests/test_pipeline.py
                </code>{" "}
                + urban/rural policy verification).
              </p>
            </div>
            <span className="inline-flex items-center self-start rounded-full border border-[#16A34A]/40 bg-[#16A34A]/12 px-3 py-1 text-xs font-medium text-[#166534] dark:border-[#34D399]/40 dark:bg-[#34D399]/14 dark:text-[#D1FAE5]">
              0 API Crashes
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[var(--rule)]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[var(--rule)] bg-[var(--bg)] text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Cases</th>
                  <th className="px-4 py-3 font-medium">Measured Result</th>
                  <th className="px-4 py-3 font-medium">Observation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)]">
                {TEST_SUITE_CATEGORIES.map((row) => (
                  <tr key={row.cat} className="hover:bg-[var(--bg)]/60">
                    <td className="px-4 py-3 font-medium text-[var(--text)]">
                      {row.cat}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-[var(--muted)]">
                      {row.cases}
                    </td>
                    <td className="px-4 py-3 font-medium tabular-nums text-[var(--accent)]">
                      {row.outcome}
                    </td>
                    <td className="px-4 py-3 text-[var(--muted)]">
                      {row.note}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
