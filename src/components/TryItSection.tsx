import { useEffect, useId, useMemo, useState } from "react";
import { PrimaryButton } from "@/components/PrimaryButton";
import type { ComingSoonPayload } from "@/components/ComingSoonModal";
import { TryItVisualizer } from "@/components/three/TryItVisualizer";
import { useTheme } from "@/context/ThemeContext";
import { DEPARTMENTS, type Department } from "@/data/departments";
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
  "No water for 6 days",
  "Fallen electric wire",
  "Pension not credited",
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
    deptId: 9,
    urgency: "Critical",
    expectedTime: "Immediate to 2 days",
    terms: ["fire", "smoke", "cylinder", "burn", "blaze", "extinguish"],
  },
  {
    deptId: 4,
    urgency: "Critical",
    expectedTime: "1 to 7 days",
    terms: [
      "wire",
      "electric",
      "electricity",
      "power",
      "transformer",
      "voltage",
      "outage",
      "meter",
      "shock",
    ],
  },
  {
    deptId: 7,
    urgency: "Critical",
    expectedTime: "2 to 14 days",
    terms: ["police", "theft", "assault", "fir", "harass", "crime", "stolen"],
  },
  {
    deptId: 10,
    urgency: "Critical",
    expectedTime: "Immediate to 5 days",
    terms: ["flood", "landslide", "cyclone", "earthquake", "collapse", "relief"],
  },
  {
    deptId: 14,
    urgency: "Critical",
    expectedTime: "3 to 14 days",
    terms: ["woman", "women", "child", "anganwadi", "nutrition", "minor"],
  },
  {
    deptId: 3,
    urgency: "High",
    expectedTime: "8 to 30 days",
    terms: [
      "water",
      "pipeline",
      "sewage",
      "borewell",
      "tap",
      "supply",
      "drainage",
      "contaminated",
    ],
  },
  {
    deptId: 27,
    urgency: "Medium",
    expectedTime: "15 to 45 days",
    terms: ["pension", "provident", "epf", "pf", "retire", "gratuity", "arrears"],
  },
  {
    deptId: 5,
    urgency: "High",
    expectedTime: "10 to 30 days",
    terms: ["road", "pothole", "highway", "bridge", "flyover", "tar", "footpath"],
  },
  {
    deptId: 2,
    urgency: "Medium",
    expectedTime: "5 to 15 days",
    terms: [
      "garbage",
      "waste",
      "streetlight",
      "lamp",
      "sanitation",
      "sweeping",
      "ward",
      "municipal",
    ],
  },
  {
    deptId: 11,
    urgency: "High",
    expectedTime: "3 to 15 days",
    terms: ["hospital", "clinic", "doctor", "medicine", "ambulance", "health"],
  },
  {
    deptId: 12,
    urgency: "Medium",
    expectedTime: "14 to 30 days",
    terms: ["school", "classroom", "teacher", "textbook", "mid-day"],
  },
  {
    deptId: 13,
    urgency: "Medium",
    expectedTime: "15 to 45 days",
    terms: ["university", "college", "hostel", "degree", "exam"],
  },
  {
    deptId: 17,
    urgency: "High",
    expectedTime: "7 to 21 days",
    terms: ["bank", "atm", "upi", "loan", "fraud", "cheque"],
  },
  {
    deptId: 20,
    urgency: "Medium",
    expectedTime: "7 to 20 days",
    terms: ["train", "railway", "station", "coach", "ticket"],
  },
  {
    deptId: 22,
    urgency: "Low",
    expectedTime: "7 to 15 days",
    terms: ["telecom", "network", "broadband", "sim", "signal", "spam"],
  },
  {
    deptId: 28,
    urgency: "High",
    expectedTime: "10 to 30 days",
    terms: ["crop", "farmer", "urea", "mandi", "irrigation", "seeds"],
  },
  {
    deptId: 30,
    urgency: "High",
    expectedTime: "5 to 15 days",
    terms: ["ration", "pds", "grain", "wheat", "dealer"],
  },
  {
    deptId: 31,
    urgency: "Medium",
    expectedTime: "30 days statutory",
    terms: ["rti", "disclosure", "appeal", "pio"],
  },
  {
    deptId: 33,
    urgency: "Medium",
    expectedTime: "15 to 30 days",
    terms: ["passport", "visa", "immigration", "embassy"],
  },
  {
    deptId: 34,
    urgency: "Medium",
    expectedTime: "10 to 25 days",
    terms: ["aadhaar", "uidai", "biometric", "enrolment"],
  },
  {
    deptId: 40,
    urgency: "High",
    expectedTime: "3 to 14 days",
    terms: ["lpg", "gas", "png", "cooking", "refill"],
  },
];

function classifyComplaint(
  input: string,
  pinnedDeptId?: number,
): ClassificationResult {
  const normalized = input.trim().toLowerCase();

  if (!normalized) {
    return {
      department: DEPARTMENTS[2],
      urgency: "High",
      expectedTime: "8 to 30 days",
      hasMatch: false,
    };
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

  // General municipal / public works fallback when plain English doesn't match a keyword
  const defaultGeneral =
    normalized.length > 18 ? DEPARTMENTS[1] : DEPARTMENTS[0];
  return {
    department: defaultGeneral,
    urgency: "Medium",
    expectedTime: "10 to 30 days",
    hasMatch: true,
  };
}

export function TryItSection({
  enable3D,
  draftPreset,
  onOpenComingSoon,
}: TryItSectionProps) {
  const { theme } = useTheme();
  const [complaintText, setComplaintText] = useState("");
  const [pinnedDeptId, setPinnedDeptId] = useState<number | undefined>(
    undefined,
  );
  const [pulseKey, setPulseKey] = useState(0);
  const textareaId = useId();
  const hintId = useId();

  useEffect(() => {
    if (!draftPreset) return;
    setComplaintText(draftPreset.text);
    setPinnedDeptId(draftPreset.deptId);
    setPulseKey((prev) => prev + 1);
  }, [draftPreset]);

  const result = useMemo(
    () => classifyComplaint(complaintText, pinnedDeptId),
    [complaintText, pinnedDeptId],
  );

  const handleChipClick = (chip: string) => {
    setComplaintText(chip);
    setPinnedDeptId(undefined);
    setPulseKey((prev) => prev + 1);
  };

  const handleTextChange = (value: string) => {
    setComplaintText(value);
    setPinnedDeptId(undefined);
    setPulseKey((prev) => prev + 1);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onOpenComingSoon({
      actionLabel: "Analyse complaint",
      targetPath: "/file",
      draftText: complaintText,
    });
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
                    ? `Matched to Dept. ${String(result.department.id).padStart(2, "0")}: ${result.department.name}`
                    : "Start typing or pick a sample below to trace the route."}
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

                <div>
                  <PrimaryButton
                    type="submit"
                    className="w-full sm:w-auto shrink-0"
                  >
                    Analyse complaint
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
