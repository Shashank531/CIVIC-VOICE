export interface BenchmarkEntry {
  id: string;
  label: string;
  shortLabel: string;
  value: number;
  unit: "%" | "MB";
  category: "accuracy" | "compression" | "validation";
  subtext: string;
  details: string;
  accent?: boolean;
}

export const PIPELINE_ACCURACY_BENCHMARKS: BenchmarkEntry[] = [
  {
    id: "dept-rf40",
    label: "Department Classifier · RF-40 (80/20 Holdout)",
    shortLabel: "Dept RF-40",
    value: 98.4,
    unit: "%",
    category: "accuracy",
    subtext: "Weighted F1: 0.9840 · n_test = 6,300",
    details:
      "Production 97-ministry classifier trained on 25,200 complaints with Combined + RFE (500 features).",
    accent: true,
  },
  {
    id: "noleak-orig",
    label: "Unseen Natural CPGRAMS Complaints (GRV)",
    shortLabel: "Natural GRV",
    value: 98.18,
    unit: "%",
    category: "accuracy",
    subtext: "Weighted F1: 0.9823 · n = 880 real texts",
    details:
      "Real citizen complaints held out strictly BEFORE train-side augmentation.",
    accent: true,
  },
  {
    id: "live500-grv",
    label: "500-Query Audit · Held-Out Natural (GRV)",
    shortLabel: "500-Audit GRV",
    value: 96.8,
    unit: "%",
    category: "accuracy",
    subtext: "242 / 250 matched live on POST /analyze",
    details:
      "250 unseen natural grievances tested end-to-end against live FastAPI.",
  },
  {
    id: "live500-syn",
    label: "500-Query Audit · Held-Out Unique Syn (SYN)",
    shortLabel: "500-Audit SYN",
    value: 96.0,
    unit: "%",
    category: "accuracy",
    subtext: "144 / 150 matched across 97 ministries",
    details:
      "150 unique ministry grievances tested live over HTTP with 0 crashes.",
  },
  {
    id: "live500-all",
    label: "500-Query Live End-to-End Overall Score",
    shortLabel: "500 Overall",
    value: 86.4,
    unit: "%",
    category: "accuracy",
    subtext: "432 / 500 matched · avg 173.2 ms latency",
    details:
      "Combined 500-query benchmark (unseen GRV + SYN + 97 single-sentence OOD probes).",
    accent: true,
  },
  {
    id: "urg-rf30",
    label: "Urgency Classifier · RF-30 + Emergency Rules",
    shortLabel: "Urgency Triage",
    value: 83.4,
    unit: "%",
    category: "accuracy",
    subtext: "Weighted F1: 0.8014 · Critical/High rules",
    details:
      "4-level severity triage backed by deterministic life-safety & prolonged delay overrides.",
  },
  {
    id: "res-lr",
    label: "Resolution Window Classifier · 3-Class Pace",
    shortLabel: "Resolution Pace",
    value: 48.11,
    unit: "%",
    category: "accuracy",
    subtext: "Fast (3–7d) · Medium (8–30d) · Slow (30+d)",
    details:
      "LogisticRegression pace estimator reflecting real-world turnaround variance across ministries.",
  },
];

export const NLP_TECHNIQUE_BENCHMARKS: BenchmarkEntry[] = [
  {
    id: "bow-lr",
    label: "Bag of Words (5,000 features) · Logistic Reg",
    shortLabel: "BoW (5k)",
    value: 99.65,
    unit: "%",
    category: "compression",
    subtext: "Train shape (25,200 × 5,000)",
    details:
      "High-dimensional unigram+bigram frequency baseline before feature compression.",
  },
  {
    id: "tfidf-lr",
    label: "TF-IDF Sublinear (5,000 features) · Logistic Reg",
    shortLabel: "TF-IDF (5k)",
    value: 98.75,
    unit: "%",
    category: "compression",
    subtext: "Train shape (25,200 × 5,000)",
    details:
      "Sublinear term-frequency inverse-document weighting across 97 ministry vocabularies.",
  },
  {
    id: "lemma-rf",
    label: "SpaCy Lemmatization (Selected Normalization)",
    shortLabel: "Lemmatization",
    value: 98.56,
    unit: "%",
    category: "compression",
    subtext: "+0.06% over Porter Stemming",
    details:
      "Selected for production because lemma forms preserve Hinglish tokens and NER clarity.",
    accent: true,
  },
  {
    id: "stem-rf",
    label: "Porter Stemming Baseline Normalization",
    shortLabel: "Porter Stem",
    value: 98.49,
    unit: "%",
    category: "compression",
    subtext: "Trained on identical RFE-500 split",
    details:
      "Aggressive suffix truncation loses legal/administrative terminology nuance.",
  },
  {
    id: "prod-rfe-rf",
    label: "Production Combined + RFE (500 feats) · RF-40",
    shortLabel: "Prod RFE RF",
    value: 98.4,
    unit: "%",
    category: "compression",
    subtext: "10× fewer features (5,014 → 500)",
    details:
      "Tree ensemble captures non-linear domain signals while staying compact at 11.96 MB.",
    accent: true,
  },
  {
    id: "rfe-lr",
    label: "Combined + RFE (500 feats) · Linear LR",
    shortLabel: "RFE Linear",
    value: 86.05,
    unit: "%",
    category: "compression",
    subtext: "Linear hyperplane on compressed matrix",
    details:
      "Demonstrates why Random Forest (98.40%) outperforms Linear models (-12.35% gap) after RFE.",
  },
];

export const FOOTPRINT_BENCHMARKS = NLP_TECHNIQUE_BENCHMARKS;

export const VALIDATION_PROGRESSION: BenchmarkEntry[] = [
  {
    id: "api-uptime",
    label: "500-Query Live API Stability (HTTP 200)",
    shortLabel: "API Uptime",
    value: 100.0,
    unit: "%",
    category: "validation",
    subtext: "500 / 500 succeeded · 0 crashes",
    details:
      "All 500 adversarial, Hinglish, real & OOD complaints completed cleanly without errors.",
    accent: true,
  },
  {
    id: "val-grv500",
    label: "500-Query Live · Unseen Natural GRV",
    shortLabel: "500 GRV",
    value: 96.8,
    unit: "%",
    category: "validation",
    subtext: "242 / 250 real citizen texts matched",
    details:
      "Held-out natural CPGRAMS citizen grievances classified accurately over HTTP.",
  },
  {
    id: "val-syn500",
    label: "500-Query Live · Unseen Unique Syn",
    shortLabel: "500 SYN",
    value: 96.0,
    unit: "%",
    category: "validation",
    subtext: "144 / 150 unique 97-ministry texts",
    details:
      "Non-overlapping synthetic complaints covering central ministries.",
  },
  {
    id: "noleak-comb-val",
    label: "No-Leak Unseen 97-Class Evaluation",
    shortLabel: "No-Leak 97",
    value: 95.52,
    unit: "%",
    category: "validation",
    subtext: "n = 2,971 unseen · Weighted F1 0.9553",
    details:
      "Strict train/test separation prior to synthetic expansion.",
  },
  {
    id: "live-500",
    label: "Final 500-Query Overall Department Match",
    shortLabel: "500 Overall",
    value: 86.4,
    unit: "%",
    category: "validation",
    subtext: "432 / 500 matched · F1 = 0.8520",
    details:
      "Live HTTP POST /analyze accuracy combining unseen corpus + hard OOD edge probes.",
    accent: true,
  },
  {
    id: "cat1-post",
    label: "Zero-Overlap 97-Dept Single-Sentence Probe (Post)",
    shortLabel: "97-OOD Post",
    value: 56.7,
    unit: "%",
    category: "validation",
    subtext: "55 / 97 exact (+10 over 46.39% baseline)",
    details:
      "Hardest unseen one-sentence probes across all 97 ministries after no-leak retraining.",
  },
  {
    id: "cat1-base",
    label: "Zero-Overlap 97-Dept Probe (Initial Pre-Fix)",
    shortLabel: "97-OOD Pre",
    value: 46.39,
    unit: "%",
    category: "validation",
    subtext: "45 / 97 exact matches · baseline",
    details:
      "Initial one-sentence out-of-distribution test before clean-split retraining.",
  },
];

export interface SliceItem {
  label: string;
  count: number;
  percentage: number;
  colorLight: string;
  colorDark: string;
  note: string;
}

export const URGENCY_DISTRIBUTION: SliceItem[] = [
  {
    label: "High",
    count: 20998,
    percentage: 66.7,
    colorLight: "#EA580C",
    colorDark: "#FB923C",
    note: "Extended delays (30+/60/90d), vulnerable citizens, strong negative urgency",
  },
  {
    label: "Critical",
    count: 4563,
    percentage: 14.5,
    colorLight: "#C20114",
    colorDark: "#FF4D5A",
    note: "Safety, life-threat & emergency complaints (backed by rule override)",
  },
  {
    label: "Medium",
    count: 3705,
    percentage: 11.8,
    colorLight: "#CA8A04",
    colorDark: "#FACC15",
    note: "Standard service delivery backlog or administrative follow-up",
  },
  {
    label: "Low",
    count: 2234,
    percentage: 7.1,
    colorLight: "#16A34A",
    colorDark: "#34D399",
    note: "General queries, portal suggestions & informational requests",
  },
];

export const RESOLUTION_DISTRIBUTION: SliceItem[] = [
  {
    label: "Medium (8–30 days)",
    count: 12898,
    percentage: 40.9,
    colorLight: "#0C120C",
    colorDark: "#ECEBF3",
    note: "Standard ministry grievance resolution window",
  },
  {
    label: "Fast (3–7 days)",
    count: 9435,
    percentage: 30.0,
    colorLight: "#C20114",
    colorDark: "#FF4D5A",
    note: "Rapid escalation & urgent utility/emergency turnaround",
  },
  {
    label: "Slow (30+ days)",
    count: 9167,
    percentage: 29.1,
    colorLight: "#6D7275",
    colorDark: "#9BA3A6",
    note: "Multi-department, land, pension & legal clearance cases",
  },
];

export const CORPUS_COMPOSITION_MODES = {
  origin: {
    title: "Unique Corpus Origin (16,455 unique texts)",
    centerBig: "16,455",
    centerSub: "unique complaints",
    slices: [
      {
        label: "Synthetic 97-Dept Corpus",
        count: 12059,
        percentage: 73.3,
        colorLight: "#C20114",
        colorDark: "#FF4D5A",
        note: "Covers all 97 Central Ministries & Departments (data/generate_synthetic.py)",
      },
      {
        label: "Original CPGRAMS (GRV)",
        count: 4396,
        percentage: 26.7,
        colorLight: "#0C120C",
        colorDark: "#ECEBF3",
        note: "Real citizen grievances across 12 core ministries (cpgrams_raw.csv)",
      },
    ],
  },
  split: {
    title: "Stratified Train / Test Split (31,500 rows)",
    centerBig: "31,500",
    centerSub: "total rows",
    slices: [
      {
        label: "Training Split (80%)",
        count: 25200,
        percentage: 80.0,
        colorLight: "#C20114",
        colorDark: "#FF4D5A",
        note: "Stratified across all 97 department labels (random_state=42)",
      },
      {
        label: "Testing Split (20%)",
        count: 6300,
        percentage: 20.0,
        colorLight: "#0C120C",
        colorDark: "#ECEBF3",
        note: "Held-out evaluation set across 97 classes",
      },
    ],
  },
  bench500: {
    title: "500-Query Live Audit Outcome (500 requests)",
    centerBig: "86.4%",
    centerSub: "432 / 500 match",
    slices: [
      {
        label: "Matched Dept (Pass)",
        count: 432,
        percentage: 86.4,
        colorLight: "#16A34A",
        colorDark: "#34D399",
        note: "Includes 242/250 GRV (96.8%), 144/150 SYN (96.0%) & 45/97 OOD probes",
      },
      {
        label: "Missed / Ambiguous Dept",
        count: 68,
        percentage: 13.6,
        colorLight: "#C20114",
        colorDark: "#FF4D5A",
        note: "Mainly overlapping ministries on zero-overlap single-sentence OOD probes",
      },
    ],
  },
} as const;

export const URGENCY_CLASS_METRICS = [
  { label: "Critical", support: 936, precision: 99, recall: 81, f1: 89 },
  { label: "High", support: 4161, precision: 81, recall: 100, f1: 89 },
  { label: "Low", support: 438, precision: 85, recall: 45, f1: 58 },
  { label: "Medium", support: 765, precision: 95, recall: 19, f1: 32 },
] as const;

export const FEATURE_ENGINEERING_STUDIES = [
  { label: "Bag of Words (5,000) · LR", value: 99.65, note: "(25200, 5000)" },
  { label: "TF-IDF (5,000) · LR", value: 98.75, note: "(25200, 5000)" },
  { label: "Lemmatization · RF (100 trees)", value: 98.56, note: "Selected (+0.06%)" },
  { label: "Stemming (Porter) · RF", value: 98.49, note: "Baseline norm" },
  { label: "Combined + RFE (500) · RF-40", value: 98.4, note: "Production model" },
  { label: "Combined + RFE (500) · LR", value: 86.05, note: "(25200, 500)" },
] as const;

export const TEST_SUITE_CATEGORIES = [
  {
    cat: "Cat 1 · 97-Dept Coverage",
    cases: 97,
    outcome: "45/97 → 55/97 (56.70%)",
    crashes: 0,
    note: "+10 matches after no-leak clean-split retrain",
  },
  {
    cat: "Cat 2 · Urgency Override",
    cases: 12,
    outcome: "3/3 Critical (0.99)",
    crashes: 0,
    note: "Rule override catches death, gas leak, hospital refusal",
  },
  {
    cat: "Cat 3 · Code-Mixed Hinglish",
    cases: 8,
    outcome: "8/8 valid responses",
    crashes: 0,
    note: "Hindi words preserved during stopword filtering",
  },
  {
    cat: "Cat 4 · Short Complaints",
    cases: 10,
    outcome: "10/10 handled cleanly",
    crashes: 0,
    note: "Graceful routing even on brief phrasing",
  },
  {
    cat: "Cat 5 · Edge / SQLi / XSS / 500w",
    cases: 10,
    outcome: "10/10 survived intact",
    crashes: 0,
    note: "Parameterized SQLite intact; 1-char returns clean HTTP 400",
  },
  {
    cat: "Cat 6 · Foreign Languages",
    cases: 5,
    outcome: "5/5 handled without crash",
    crashes: 0,
    note: "Spanish, French, German, Chinese, Arabic inputs survived",
  },
  {
    cat: "Cat 7 · Ambiguous Inputs",
    cases: 7,
    outcome: "7/7 valid predictions",
    crashes: 0,
    note: "Low-confidence graceful routing with fallback charter",
  },
  {
    cat: "Urban / Rural Policy Context",
    cases: 3,
    outcome: "3/3 exact context match",
    crashes: 0,
    note: "AMRUT 2.0 (urban), Jal Jeevan Mission (rural), General fallback",
  },
] as const;

export const LIVE_500_BENCHMARK_SUMMARY = {
  total: 500,
  httpOk: 500,
  crashes: 0,
  overallHits: 432,
  overallPct: 86.4,
  weightedF1: 0.852,
  avgLatencyMs: 173.2,
  p95LatencyMs: 261.7,
  slices: [
    {
      label: "Held-Out Original CPGRAMS (GRV)",
      hits: 242,
      total: 250,
      pct: 96.8,
      note: "Real citizen grievances unseen during runtime test",
    },
    {
      label: "Held-Out Unique Synthetic (SYN)",
      hits: 144,
      total: 150,
      pct: 96.0,
      note: "97-ministry coverage queries tested live over HTTP",
    },
    {
      label: "97-Dept Hand-Crafted OOD Probes",
      hits: 45,
      total: 97,
      pct: 46.39,
      note: "Zero-overlap single-sentence ministry edge probes",
    },
    {
      label: "Urgency Match (Labeled n=402)",
      hits: 289,
      total: 402,
      pct: 71.89,
      note: "Live RF-30 + emergency rule override vs ground truth",
    },
    {
      label: "Resolution Window (n=400)",
      hits: 164,
      total: 400,
      pct: 41.0,
      note: "Fast / Medium / Slow 3-class turnaround classification",
    },
    {
      label: "Context & Override Sanity Checks",
      hits: 2,
      total: 3,
      pct: 66.67,
      note: "Urban AMRUT 2.0 (1/1) + gas-leak Critical 0.99 override (1/2)",
    },
  ],
} as const;

export interface Live500Sample {
  id: string;
  slice: string;
  passed: boolean;
  expected: string;
  got: string;
  confidence: number;
  urgencyExp: string;
  urgencyGot: string;
}

export const LIVE_500_SAMPLES: readonly Live500Sample[] = [
  {
    id: "#001",
    slice: "Held-Out GRV",
    passed: true,
    expected: "Ministry of Road Transport and Highways",
    got: "Ministry of Road Transport and Highways",
    confidence: 0.57,
    urgencyExp: "Low",
    urgencyGot: "Low",
  },
  {
    id: "#002",
    slice: "Held-Out GRV",
    passed: true,
    expected: "Ministry of Health and Family Welfare",
    got: "Ministry of Health and Family Welfare",
    confidence: 0.78,
    urgencyExp: "Low",
    urgencyGot: "Low",
  },
  {
    id: "#003",
    slice: "Held-Out GRV",
    passed: true,
    expected: "Ministry of Power",
    got: "Ministry of Power",
    confidence: 0.85,
    urgencyExp: "High",
    urgencyGot: "High",
  },
  {
    id: "#010",
    slice: "Held-Out GRV",
    passed: true,
    expected: "Ministry of Consumer Affairs, Food and Public Distribution",
    got: "Ministry of Consumer Affairs, Food and Public Distribution",
    confidence: 1.0,
    urgencyExp: "High",
    urgencyGot: "High",
  },
  {
    id: "#013",
    slice: "Held-Out GRV",
    passed: true,
    expected: "Ministry of Home Affairs",
    got: "Ministry of Home Affairs",
    confidence: 0.65,
    urgencyExp: "High",
    urgencyGot: "High",
  },
  {
    id: "#016",
    slice: "Held-Out GRV",
    passed: false,
    expected: "Ministry of Road Transport and Highways",
    got: "Ministry of Jal Shakti",
    confidence: 0.25,
    urgencyExp: "High",
    urgencyGot: "High",
  },
  {
    id: "#019",
    slice: "Held-Out GRV",
    passed: false,
    expected: "Ministry of Housing and Urban Affairs",
    got: "Ministry of Jal Shakti",
    confidence: 0.42,
    urgencyExp: "Low",
    urgencyGot: "Low",
  },
  {
    id: "SYN-M",
    slice: "Held-Out SYN",
    passed: false,
    expected: "Department of Justice",
    got: "Ministry of Law and Justice",
    confidence: 0.53,
    urgencyExp: "N/A",
    urgencyGot: "High",
  },
  {
    id: "OOD-1",
    slice: "97-Dept OOD",
    passed: false,
    expected: "Cabinet Secretariat",
    got: "Ministry of Home Affairs",
    confidence: 0.15,
    urgencyExp: "N/A",
    urgencyGot: "High",
  },
] as const;
