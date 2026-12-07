import { useEffect, useId, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { PrimaryButton } from "@/components/PrimaryButton";
import type { ComingSoonPayload } from "@/components/ComingSoonModal";
import { TryItVisualizer } from "@/components/three/TryItVisualizer";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import { DEPARTMENTS, type Department } from "@/data/departments";
import { analyzeComplaint } from "@/lib/api";
import { cn } from "@/lib/utils";

export interface TryDraftPreset {
  text: string;
  deptId?: number;
  key: number;
}

interface TryItSectionProps {
  enable3D: boolean;
  draftPreset?: TryDraftPreset | null;
  onOpenComingSoon: (payload: ComingSoonPayload) => void;
}

const SAMPLE_CHIPS = [
  "My crop insurance claim is still unpaid",
  "My pension has not been credited",
  "My LPG subsidy has not been credited",
] as const;

interface ClassificationResult {
  department: Department;
  urgency: "Critical" | "High" | "Medium" | "Low";
  expectedTime: string;
  hasMatch: boolean;
}

const KEYWORD_RULES: ReadonlyArray<{
  deptId: number;
  urgency: "Critical" | "High" | "Medium" | "Low";
  expectedTime: string;
  terms: string[];
}> = [
  {
    deptId: 1,
    urgency: "High",
    expectedTime: "15 to 30 days",
    terms: ["crop", "farmer", "pm-kisan", "pm kisan", "seed", "harvest"],
  },
  {
    deptId: 58,
    urgency: "Medium",
    expectedTime: "15 to 45 days",
    terms: ["pension", "pensioner", "retirement"],
  },
  {
    deptId: 34,
    urgency: "High",
    expectedTime: "7 to 21 days",
    terms: ["lpg", "cooking gas", "cylinder", "refill subsidy"],
  },
  {
    deptId: 14,
    urgency: "Medium",
    expectedTime: "15 to 30 days",
    terms: ["school", "university", "college", "scholarship", "exam", "teacher"],
  },
  {
    deptId: 26,
    urgency: "High",
    expectedTime: "10 to 30 days",
    terms: ["jal jeevan", "drinking water scheme", "water resources", "irrigation"],
  },
  {
    deptId: 21,
    urgency: "High",
    expectedTime: "7 to 21 days",
    terms: ["central hospital", "central health", "medicine", "vaccination"],
  },
  {
    deptId: 27,
    urgency: "High",
    expectedTime: "15 to 45 days",
    terms: ["provident fund", "epf", "labour", "unpaid wages", "workplace safety"],
  },
  {
    deptId: 37,
    urgency: "High",
    expectedTime: "7 to 20 days",
    terms: ["railway", "train", "rail ticket", "rail refund", "railway station"],
  },
  {
    deptId: 72,
    urgency: "Medium",
    expectedTime: "7 to 21 days",
    terms: ["telecom", "broadband", "mobile network", "telephone", "signal"],
  },
  {
    deptId: 78,
    urgency: "High",
    expectedTime: "10 to 30 days",
    terms: ["bank", "banking", "loan", "financial services", "account"],
  },
  {
    deptId: 81,
    urgency: "Medium",
    expectedTime: "15 to 30 days",
    terms: ["income tax", "tax refund", "tax return", "tds", "revenue department"],
  },
  {
    deptId: 17,
    urgency: "Medium",
    expectedTime: "15 to 30 days",
    terms: ["passport", "visa", "embassy", "consular"],
  },
];

function classifyComplaint(
  input: string,
  pinnedDeptId?: number,
): ClassificationResult {
  const normalized = input.trim().toLowerCase();

  if (!normalized) {
    return {
      department: DEPARTMENTS[0],
      urgency: "Low",
      expectedTime: "Not estimated",
      hasMatch: false,
    };
  }

  if (pinnedDeptId) {
    const pinned = DEPARTMENTS.find((d) => d.id === pinnedDeptId);
    if (pinned) {
      return {
        department: pinned,
        urgency: "Medium",
        expectedTime: "10 to 30 days",
        hasMatch: true,
      };
    }
  }

  for (const rule of KEYWORD_RULES) {
    if (rule.terms.some((term) => normalized.includes(term))) {
      const dept =
        DEPARTMENTS.find((d) => d.id === rule.deptId) ?? DEPARTMENTS[0];
      return {
        department: dept,
        urgency: rule.urgency,
        expectedTime: rule.expectedTime,
        hasMatch: true,
      };
    }
  }

  // Fallback: match against department names in DEPARTMENTS
  for (const dept of DEPARTMENTS) {
    const tokens = dept.name
      .toLowerCase()
      .split(/[/&\s]+/)
      .filter((t) => t.length >= 4);
    if (tokens.some((token) => normalized.includes(token))) {
      return {
        department: dept,
        urgency: "Medium",
        expectedTime: "10 to 30 days",
        hasMatch: true,
      };
    }
  }

  return {
    department: DEPARTMENTS[0],
    urgency: "Low",
    expectedTime: "Not estimated",
    hasMatch: false,
  };
}

export function TryItSection({
  enable3D,
  draftPreset,
}: TryItSectionProps) {
  const { theme } = useTheme();
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [complaintText, setComplaintText] = useState("");
  const [pinnedDeptId, setPinnedDeptId] = useState<number | undefined>(
    undefined,
  );
  const [pulseKey, setPulseKey] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaId = useId();
  const hintId = useId();

  useEffect(() => {
    if (!draftPreset) return;
    setComplaintText(draftPreset.text);
    setPinnedDeptId(draftPreset.deptId);
    setError(null);
    setPulseKey((prev) => prev + 1);
  }, [draftPreset]);

  const result = useMemo(
    () => classifyComplaint(complaintText, pinnedDeptId),
    [complaintText, pinnedDeptId],
  );

  const handleChipClick = (chip: string) => {
    setComplaintText(chip);
    setPinnedDeptId(undefined);
    setError(null);
    setPulseKey((prev) => prev + 1);
  };

  const handleTextChange = (value: string) => {
    setComplaintText(value);
    setPinnedDeptId(undefined);
    if (error) setError(null);
    setPulseKey((prev) => prev + 1);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = complaintText.trim();
    if (!trimmed || trimmed.length < 10) {
      setError("Please describe your complaint in at least 10 characters");
      return;
    }

    if (!user?.user_code) {
      navigate("/sign-in", {
        state: {
          redirectTo: "/file",
          prefill: trimmed,
          message:
            "Sign in with your Citizen Code first to analyze and save your complaint.",
        },
      });
      return;
    }

    setError(null);
    setIsLoading(true);
    try {
      const apiResult = await analyzeComplaint(trimmed, user.user_code);
      await refreshUser();
      const target = apiResult.complaint_ref
        ? `/results?ref=${encodeURIComponent(apiResult.complaint_ref)}`
        : "/results";
      navigate(target, {
        state: { result: apiResult, complaint: complaintText },
      });
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section
      id="try-it"
      aria-labelledby="try-it-heading"
      className="section-spacer min-h-[75vh] md:min-h-[85vh] flex items-center"
    >
      <div className="civic-container">
        <div className="civic-grid items-center gap-y-10">
          {/* Left: Interactive citizen input */}
          <div className="col-span-4 md:col-start-2 md:col-span-10 lg:col-start-2 lg:col-span-6">
            <h2
              id="try-it-heading"
              className="font-display text-[clamp(2.25rem,4.8vw,4.5rem)] leading-[1.02] tracking-[-0.03em] text-[var(--text)]"
              style={{ fontVariationSettings: '"opsz" 144, "wght" 450' }}
            >
              What&apos;s wrong?
            </h2>

            <form onSubmit={handleSubmit} className="mt-7 md:mt-9">
              <label htmlFor={textareaId} className="sr-only">
                Describe your complaint in plain English
              </label>
              <span id={hintId} className="sr-only">
                Type your complaint or choose one of the three sample issues
                below.
              </span>
              <p className="mb-4 text-sm leading-relaxed text-[var(--muted)]">
                {user
                  ? `Signed in as ${user.display_name} (${user.user_code}) — analyzed complaints are saved to your Dashboard.`
                  : "Connected to live NLP models across 97 ministries. Sign in with a short code anytime to save your history."}
              </p>

              <textarea
                id={textareaId}
                aria-describedby={hintId}
                rows={4}
                value={complaintText}
                onChange={(e) => handleTextChange(e.target.value)}
                placeholder="Write it as you would explain it to a neighbour."
                className={cn(
                  "w-full resize-y border-y border-[var(--rule-strong)] bg-transparent py-1",
                  "font-display text-xl sm:text-2xl leading-[3rem] tracking-[-0.015em] text-[var(--text)]",
                  "placeholder:text-[var(--muted)]/75",
                  "bg-[linear-gradient(to_bottom,transparent_calc(3rem-1px),var(--rule)_calc(3rem-1px))] bg-[length:100%_3rem]",
                  "focus:outline-none focus-visible:border-[var(--accent)]",
                )}
              />

              {/* Live detection strip below textarea */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
                <span>
                  {result.hasMatch
                    ? `Demo match · Dept. ${String(result.department.id).padStart(2, "0")}: ${result.department.name}`
                    : complaintText.trim()
                      ? "No central route matched in this preview. Try a central-service issue."
                      : "Start typing or pick a sample below to preview a route."}
                </span>
                {complaintText.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleTextChange("")}
                    className="underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent)] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="mt-6 flex flex-col gap-5">
                <div
                  className="flex flex-wrap items-center gap-2.5"
                  role="group"
                  aria-label="Sample complaints"
                >
                  {SAMPLE_CHIPS.map((chip) => {
                    const isSelected = complaintText.trim() === chip;
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => handleChipClick(chip)}
                        className={cn(
                          "min-h-[40px] rounded-full border px-4 py-2 text-sm transition-all duration-150 cursor-pointer active:scale-[0.97]",
                          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
                          isSelected
                            ? "border-[var(--accent)] bg-[var(--tint)] text-[var(--text)] font-medium"
                            : "border-[var(--rule-strong)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]",
                        )}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>

                {error && (
                  <p
                    role="alert"
                    className="text-sm font-medium text-[var(--accent)]"
                  >
                    {error}
                  </p>
                )}

                <div>
                  <PrimaryButton
                    type="submit"
                    disabled={isLoading}
                    className={cn(
                      "w-full sm:w-auto shrink-0",
                      isLoading && "opacity-75 cursor-wait",
                    )}
                  >
                    {isLoading ? (
                      <>
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                        <span>Analyzing your complaint...</span>
                      </>
                    ) : (
                      "Analyse complaint"
                    )}
                  </PrimaryButton>
                </div>
              </div>
            </form>
          </div>

          {/* Right: Open 3D Sheet-to-Dome routing sculpture */}
          <div className="col-span-4 md:col-start-2 md:col-span-10 lg:col-start-8 lg:col-span-5">
            <TryItVisualizer
              activeDeptId={result.department.id}
              activeDeptName={result.department.name}
              urgency={result.urgency}
              expectedTime={result.expectedTime}
              complaintText={complaintText}
              hasMatch={result.hasMatch}
              pulseKey={pulseKey}
              isDark={theme === "dark"}
              enable3D={enable3D}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
