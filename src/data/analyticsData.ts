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
    id: "bow-lr",
    label: "BoW (5,000) · Logistic Regression",
    shortLabel: "BoW LR",
    value: 99.65,
    unit: "%",
    category: "accuracy",
    subtext: "Train shape (25,200 × 5,000)",
    details: "Baseline unigram+bigram counts on 80/20 stratified split (n_test = 6,300).",
  },
  {
    id: "tfidf-lr",
    label: "TF-IDF (5,000) · Logistic Regression",
    shortLabel: "TF-IDF LR",
    value: 98.75,
    unit: "%",
    category: "accuracy",
    subtext: "Train shape (25,200 × 5,000)",
    details: "Sublinear TF weighting with unigrams + bigrams across 97 departments.",
  },
  {
    id: "dept-rf40",
    label: "Department · Random Forest (40 trees)",
    shortLabel: "Dept RF-40",
    value: 98.4,
    unit: "%",
    category: "accuracy",
    subtext: "Weighted F1: 0.9840 · 11.96 MB",
    details: "Production 97-class classifier on Combined + RFE (500 features), compress=3.",
    accent: true,
  },
  {
    id: "noleak-orig",
    label: "No-Leak Unseen Original GRV (n=880)",
    shortLabel: "No-Leak GRV",
    value: 98.18,
    unit: "%",
    category: "accuracy",
    subtext: "Weighted F1: 0.9823 · 12 core depts",
    details: "Evaluated on original CPGRAMS texts held out BEFORE any train-only augmentation.",
    accent: true,
  },
  {
    id: "noleak-comb",
    label: "No-Leak Combined Unseen (n=2,971)",
    shortLabel: "No-Leak 97",
    value: 95.52,
    unit: "%",
    category: "accuracy",
    subtext: "Weighted F1: 0.9553 · all 97 classes",
    details: "Combined unseen GRV (880) + unseen unique synthetic (2,091, 94.40%) evaluation.",
  },
  {
    id: "comb-lr",
    label: "Combined + RFE (500) · Logistic Reg",
    shortLabel: "RFE LR",
    value: 86.05,
    unit: "%",
    category: "accuracy",
    subtext: "500 selected features",
    details: "Linear baseline after RFE compression from 5,014 down to 500 features.",
  },
  {
    id: "urg-rf30",
    label: "Urgency · RF (30 trees, max_depth=10)",
    shortLabel: "Urgency RF",
    value: 83.4,
    unit: "%",
    category: "accuracy",
    subtext: "Weighted F1: 0.8014 · 0.51 MB",
    details: "Compact 4-class model backed by CRITICAL (0.99) & HIGH (0.85) keyword overrides.",
  },
  {
    id: "res-lr",
    label: "Resolution · Logistic Regression",
    shortLabel: "Resolution LR",
    value: 48.11,
    unit: "%",
    category: "accuracy",
    subtext: "Weighted F1: 0.4666 · 3-class pace",
    details: "Predicts Fast (3–7d), Medium (8–30d), Slow (30+d) from combined text+signal features.",
  },
];

export const FOOTPRINT_BENCHMARKS: BenchmarkEntry[] = [
  {
    id: "dept-raw200",
    label: "Dept RF-200 Uncompressed",
    shortLabel: "RF-200 Raw",
    value: 1094.7,
    unit: "MB",
    category: "compression",
    subtext: "1,147,922,305 bytes",
    details: "Initial 200-tree unpruned Random Forest exceeded GitHub 100 MB & free PaaS caps.",
  },
  {
    id: "dept-raw40",
    label: "Dept RF-40 Uncompressed",
    shortLabel: "RF-40 Raw",
    value: 199.68,
    unit: "MB",
    category: "compression",
    subtext: "209,376,033 bytes · 98.40% acc",
    details: "Tree reduction (100 → 40) kept 98.40% accuracy while shrinking 5.5x.",
  },
  {
    id: "dept-comp",
    label: "Dept RF-40 Compressed (joblib)",
    shortLabel: "RF-40 zlib",
    value: 11.96,
    unit: "MB",
    category: "compression",
    subtext: "12,543,324 bytes · compress=3",
    details: "98.9% smaller on disk than RF-200; safe for GitHub pushes with 0 accuracy loss.",
    accent: true,
  },
  {
    id: "urg-raw",
    label: "Urgency RF-100 Uncompressed",
    shortLabel: "Urg-100 Raw",
    value: 34.32,
    unit: "MB",
    category: "compression",
    subtext: "35,990,041 bytes",
    details: "Unbounded 100-tree urgency classifier prior to depth pruning.",
  },
  {
    id: "urg-comp",
    label: "Urgency RF-30 (depth=10, proto=4)",
    shortLabel: "Urg-30 d10",
    value: 0.51,
    unit: "MB",
    category: "compression",
    subtext: "536,650 bytes · 67x smaller",
    details: "max_depth=10, min_samples_leaf=4, max_features='sqrt' cut size by 98.5%.",
    accent: true,
  },
  {
    id: "rss-total",
    label: "Total Runtime Backend RSS",
    shortLabel: "Runtime RSS",
    value: 461.9,
    unit: "MB",
    category: "compression",
    subtext: "Libs 173.8 + Dept 209.8 + SpaCy 77.4",
    details: "Measured with psutil after lazy SpaCy load; guided Cloudflare Tunnel + Vercel split.",
  },
];

export const VALIDATION_PROGRESSION: BenchmarkEntry[] = [
  {
    id: "cat1-base",
    label: "Live 97-Dept Probe (Before Clean Split)",
    shortLabel: "Live Pre-Fix",
    value: 46.39,
    unit: "%",
    category: "validation",
    subtext: "45 / 97 exact matches · 0 crashes",
    details: "One-sentence out-of-distribution test across all 97 ministries (tests/test_pipeline.py).",
  },
  {
    id: "cat1-post",
    label: "Live 97-Dept Probe (Post-Retrain)",
    shortLabel: "Live Post-Fix",
    value: 56.7,
    unit: "%",
    category: "validation",
    subtext: "55 / 97 exact matches (+10 depts)",
    details: "Re-run against http://127.0.0.1:8000/analyze after no-leak retraining; 0 API crashes.",
    accent: true,
  },
  {
    id: "noleak-syn",
    label: "No-Leak Unseen Unique Synthetic",
    shortLabel: "Unseen Syn",
    value: 94.4,
    unit: "%",
    category: "validation",
    subtext: "n = 2,091 · 85 expanded depts",
    details: "Unique synthetic strings never duplicated across train and test.",
  },
  {
    id: "noleak-real",
    label: "No-Leak Unseen Natural CPGRAMS",
    shortLabel: "Unseen GRV",
    value: 98.18,
    unit: "%",
    category: "validation",
    subtext: "n = 880 · 12 core ministries",
    details: "Original citizen complaints held out prior to train-side augmentation.",
    accent: true,
  },
  {
    id: "live-500",
    label: "Final 500-Statement Live API Audit",
    shortLabel: "Live 500",
    value: 86.4,
    unit: "%",
    category: "validation",
    subtext: "432/500 · GRV 96.8% · SYN 96.0% · 173.2ms",
    details:
      "500 unseen/probe statements via POST /analyze (tests/test_500.py): 0 crashes, Weighted F1 = 0.8520.",
    accent: true,
  },
  {
    id: "stem-lemma",
    label: "SpaCy Lemmatization (vs Porter 98.49%)",
    shortLabel: "Lemma vs Stem",
    value: 98.56,
    unit: "%",
    category: "validation",
    subtext: "Stemming: 98.49% · Delta: +0.06%",
    details: "Lemmatization outperformed PorterStemmer on identical Combined+RFE splits.",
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
  memory: {
    title: "Runtime Backend RAM (461.9 MB peak import + SpaCy)",
    centerBig: "461.9",
    centerSub: "MB RSS",
    slices: [
      {
        label: "Dept RF Unpacked in RAM",
        count: 209.8,
        percentage: 45.4,
        colorLight: "#C20114",
        colorDark: "#FF4D5A",
        note: "40 trees expand from 11.96 MB disk to 209.8 MB live memory",
      },
      {
        label: "Python + ML Libraries",
        count: 173.8,
        percentage: 37.6,
        colorLight: "#0C120C",
        colorDark: "#ECEBF3",
        note: "FastAPI, Scikit-learn, Pandas, NumPy, NLTK",
      },
      {
        label: "SpaCy en_core_web_sm (Lazy)",
        count: 77.4,
        percentage: 16.8,
        colorLight: "#565B5E",
        colorDark: "#9BA3A6",
        note: "Loaded once on first request via _get_nlp()",
      },
      {
        label: "Urgency RF-30 + Resolution LR",
        count: 0.9,
        percentage: 0.2,
        colorLight: "#16A34A",
        colorDark: "#34D399",
        note: "Depth-limited tree & linear weights (< 1 MB)",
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
