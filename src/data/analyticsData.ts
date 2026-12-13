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
    id: "dept-noleak",
    label: "Department · Full TF-IDF LogReg (No-Leak, n=2,889)",
    shortLabel: "Dept No-Leak",
    value: 99.07,
    unit: "%",
    category: "accuracy",
    subtext: "Weighted F1: 0.9905 · 5,000-feat TF-IDF · 3.71 MB",
    details:
      "Production 97-ministry LogisticRegression evaluated on deduplicated unseen GRV + SYN complaints.",
    accent: true,
  },
  {
    id: "noleak-orig",
    label: "No-Leak Natural CPGRAMS (12 core depts, n=798)",
    shortLabel: "Natural GRV",
    value: 99.25,
    unit: "%",
    category: "accuracy",
    subtext: "Weighted F1: 0.9921 · n = 798 unseen real texts",
    details:
      "Real citizen complaints held out strictly BEFORE train-only balancing.",
  },
  {
    id: "noleak-syn",
    label: "No-Leak Synthetic Holdout (85 depts, n=2,091)",
    shortLabel: "Synthetic 85",
    value: 99.0,
    unit: "%",
    category: "accuracy",
    subtext: "Weighted F1: 0.9899 · n = 2,091 unseen unique texts",
    details:
      "Held-out unique synthetic complaints across the 85 expanded central ministries.",
  },
  {
    id: "ood-probe",
    label: "97-Dept Single-Sentence OOD Probe (Live API)",
    shortLabel: "97-OOD Probe",
    value: 80.41,
    unit: "%",
    category: "accuracy",
    subtext: "78 / 97 matched live on POST /analyze (0 crashes)",
    details:
      "Hand-crafted one-sentence probes across all 97 ministries via tests/test_pipeline.py.",
    accent: true,
  },
  {
    id: "urg-rf30",
    label: "Urgency · RF-30 (Standard 80/20 Split, n=6,300)",
    shortLabel: "Urgency RF-30",
    value: 82.24,
    unit: "%",
    category: "accuracy",
    subtext: "Weighted F1: 0.7819 · 5,014 Combined + keyword override",
    details:
      "4-level severity triage (30 trees, depth 10) backed by deterministic Critical/High keyword rules.",
  },
  {
    id: "res-lr",
    label: "Resolution · LogReg (Standard 80/20 Split, n=6,300)",
    shortLabel: "Resolution LR",
    value: 48.06,
    unit: "%",
    category: "accuracy",
    subtext: "Weighted F1: 0.4726 · 5,014 Combined · 30/40/30 seeded",
    details:
      "LogisticRegression pace estimator (Fast/Medium/Slow) bounded by seeded synthetic turnaround labels.",
  },
];

export const NLP_TECHNIQUE_BENCHMARKS: BenchmarkEntry[] = [
  {
    id: "bow-lr",
    label: "Bag of Words (5,000) · LogReg (Standard 80/20 Split)",
    shortLabel: "BoW (5k)",
    value: 99.78,
    unit: "%",
    category: "compression",
    subtext: "Standalone experiment · train shape (25,200 × 5,000)",
    details:
      "High-dimensional unigram+bigram frequency baseline; not concatenated with TF-IDF in production.",
  },
  {
    id: "tfidf-lr",
    label: "Full TF-IDF (5,000) · LogReg [Prod] (Standard 80/20 Split)",
    shortLabel: "TF-IDF (5k)",
    value: 98.7,
    unit: "%",
    category: "compression",
    subtext: "Production Department input · (25,200 × 5,000)",
    details:
      "Sublinear TF-IDF unigrams + bigrams preserving rare local-civic vocabulary across 97 ministries.",
    accent: true,
  },
  {
    id: "stem-rf",
    label: "Porter Stemming · Combined+RFE RF-40 (Historical 80/20)",
    shortLabel: "Porter Stem",
    value: 98.17,
    unit: "%",
    category: "compression",
    subtext: "Historical Combined+RFE (500) RF-40 comparison",
    details:
      "0.19% higher than lemmatization in the legacy RFE+RF-40 comparison; not deployed in production.",
  },
  {
    id: "lemma-rf",
    label: "spaCy Lemmatization [Prod] · Combined+RFE RF-40 (80/20)",
    shortLabel: "Lemmatization",
    value: 97.98,
    unit: "%",
    category: "compression",
    subtext: "Production NLP normalizer · preserves dictionary roots & NER",
    details:
      "Chosen for production because valid root lemmas keep POS tagging and NER flags accurate.",
    accent: true,
  },
  {
    id: "rfe-rf",
    label: "Combined + RFE (500) · RF-40 (Standard 80/20 Split)",
    shortLabel: "RFE RF-40",
    value: 97.98,
    unit: "%",
    category: "compression",
    subtext: "Experimental comparison only (5,014 → 500 features)",
    details:
      "40-tree Random Forest comparison on RFE-selected features; superseded by full TF-IDF LogReg.",
  },
  {
    id: "rfe-lr",
    label: "Combined + RFE (500) · LogReg (Standard 80/20 Split)",
    shortLabel: "RFE LogReg",
    value: 85.57,
    unit: "%",
    category: "compression",
    subtext: "Experimental only · rejected for production (-13.13% vs TF-IDF)",
    details:
      "Demonstrates why aggressive RFE pruning hurts linear separation across 97 closely related ministries.",
  },
];

export const FOOTPRINT_BENCHMARKS = NLP_TECHNIQUE_BENCHMARKS;

export const VALIDATION_PROGRESSION: BenchmarkEntry[] = [
  {
    id: "api-uptime",
    label: "149-Case Live Pipeline Audit Stability (tests/test_pipeline.py)",
    shortLabel: "149-Audit OK",
    value: 100.0,
    unit: "%",
    category: "validation",
    subtext: "149 / 149 completed · 0 API crashes",
    details:
      "All 149 OOD, urgency-override, Hinglish, short, adversarial, foreign, and ambiguous queries completed cleanly.",
    accent: true,
  },
  {
    id: "val-noleak-grv",
    label: "No-Leak Natural CPGRAMS (12 core depts, n=798)",
    shortLabel: "No-Leak GRV",
    value: 99.25,
    unit: "%",
    category: "validation",
    subtext: "Weighted F1: 0.9921 · unseen real citizen texts",
    details:
      "Held-out natural grievances deduplicated strictly before train-only balancing.",
  },
  {
    id: "val-noleak-all",
    label: "No-Leak Combined 97-Class Validation (n=2,889)",
    shortLabel: "No-Leak 97",
    value: 99.07,
    unit: "%",
    category: "validation",
    subtext: "Weighted F1: 0.9905 · full TF-IDF LogisticRegression",
    details:
      "Verified current production Department classifier accuracy across all 97 classes with zero text overlap.",
    accent: true,
  },
  {
    id: "val-noleak-syn",
    label: "No-Leak Synthetic Holdout (85 depts, n=2,091)",
    shortLabel: "No-Leak SYN",
    value: 99.0,
    unit: "%",
    category: "validation",
    subtext: "Weighted F1: 0.9899 · non-overlapping synthetic texts",
    details:
      "Unique synthetic complaints across the 85 ministries not present in cpgrams_raw.csv.",
  },
  {
    id: "cat1-ood",
    label: "97-Dept Single-Sentence OOD Probe (Current 480-Civic Retrain)",
    shortLabel: "97-OOD Now",
    value: 80.41,
    unit: "%",
    category: "validation",
    subtext: "78 / 97 exact matches · live POST /analyze",
    details:
      "Current OOD probe score after full-TF-IDF LogReg + 480 local-civic examples (+23.71 pts over prior 55/97).",
    accent: true,
  },
  {
    id: "cat1-prev",
    label: "97-Dept Single-Sentence OOD Probe (Prior 55/97 Baseline)",
    shortLabel: "97-OOD Mid",
    value: 56.7,
    unit: "%",
    category: "validation",
    subtext: "55 / 97 matches · earlier no-leak RF baseline",
    details:
      "Intermediate benchmark before switching Department routing to full TF-IDF LogisticRegression.",
  },
  {
    id: "cat1-base",
    label: "97-Dept Single-Sentence OOD Probe (Initial 45/97 Baseline)",
    shortLabel: "97-OOD Pre",
    value: 46.39,
    unit: "%",
    category: "validation",
    subtext: "45 / 97 matches · initial pre-fix baseline",
    details:
      "Initial zero-overlap out-of-distribution test prior to clean-split retraining.",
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
    count: 21285,
    percentage: 67.6,
    colorLight: "#EA580C",
    colorDark: "#FB923C",
    note: "Extended delays (30+/60/90d), vulnerable citizens, keyword-rule assigned in cpgrams_clean.csv",
  },
  {
    label: "Critical",
    count: 4477,
    percentage: 14.2,
    colorLight: "#C20114",
    colorDark: "#FF4D5A",
    note: "Life-safety & emergency complaints (backed at runtime by CRITICAL_URGENCY_KEYWORDS override)",
  },
  {
    label: "Medium",
    count: 3687,
    percentage: 11.7,
    colorLight: "#CA8A04",
    colorDark: "#FACC15",
    note: "Standard service delivery delay or administrative follow-up",
  },
  {
    label: "Low",
    count: 2051,
    percentage: 6.5,
    colorLight: "#16A34A",
    colorDark: "#34D399",
    note: "General queries, portal suggestions & informational requests",
  },
];

export const RESOLUTION_DISTRIBUTION: SliceItem[] = [
  {
    label: "Medium (8–30 days)",
    count: 12757,
    percentage: 40.5,
    colorLight: "#0C120C",
    colorDark: "#ECEBF3",
    note: "Seeded pseudo-random bucket (intended 40% share) in cpgrams_clean.csv",
  },
  {
    label: "Fast (3–7 days)",
    count: 9567,
    percentage: 30.4,
    colorLight: "#C20114",
    colorDark: "#FF4D5A",
    note: "Seeded pseudo-random bucket (intended 30% share) in cpgrams_clean.csv",
  },
  {
    label: "Slow (30+ days)",
    count: 9176,
    percentage: 29.1,
    colorLight: "#6D7275",
    colorDark: "#9BA3A6",
    note: "Seeded pseudo-random bucket (intended 30% share) in cpgrams_clean.csv",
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
        count: 12469,
        percentage: 75.8,
        colorLight: "#C20114",
        colorDark: "#FF4D5A",
        note: "Unique SYN texts in cpgrams_clean.csv covering all 97 ministries + 480 local-civic examples",
      },
      {
        label: "Original CPGRAMS (GRV)",
        count: 3986,
        percentage: 24.2,
        colorLight: "#0C120C",
        colorDark: "#ECEBF3",
        note: "Unique real citizen GRV texts retained in cpgrams_clean.csv across 12 core ministries",
      },
    ],
  },
  split: {
    title: "Standard 80/20 Split (31,500 rows)",
    centerBig: "31,500",
    centerSub: "total rows",
    slices: [
      {
        label: "Training Split (80%)",
        count: 25200,
        percentage: 80.0,
        colorLight: "#C20114",
        colorDark: "#FF4D5A",
        note: "Stratified on department (random_state=42) for Urgency & Resolution training",
      },
      {
        label: "Testing Split (20%)",
        count: 6300,
        percentage: 20.0,
        colorLight: "#0C120C",
        colorDark: "#ECEBF3",
        note: "Standard 80/20 evaluation split; Department separately uses n=2,889 no-leak validation",
      },
    ],
  },
  probe149: {
    title: "149-Case Live Pipeline Audit (tests/test_pipeline.py)",
    centerBig: "149",
    centerSub: "0 API crashes",
    slices: [
      {
        label: "Cat 1 OOD Matched (78/97)",
        count: 78,
        percentage: 52.3,
        colorLight: "#16A34A",
        colorDark: "#34D399",
        note: "78 of 97 single-sentence OOD ministry probes routed to exact target department",
      },
      {
        label: "Cat 2–7 Robustness Probes",
        count: 52,
        percentage: 34.9,
        colorLight: "#0C120C",
        colorDark: "#ECEBF3",
        note: "12 Urgency + 8 Hinglish + 10 Short + 10 Edge/SQLi/XSS + 5 Foreign + 7 Ambiguous (0 crashes)",
      },
      {
        label: "Cat 1 OOD Missed (19/97)",
        count: 19,
        percentage: 12.8,
        colorLight: "#C20114",
        colorDark: "#FF4D5A",
        note: "Overlapping parent/child ministries (e.g., Communications vs Dept of Posts)",
      },
    ],
  },
} as const;

export const URGENCY_CLASS_METRICS = [
  { label: "Critical", support: 941, precision: 100, recall: 79, f1: 89 },
  { label: "High", support: 4163, precision: 79, recall: 100, f1: 88 },
  { label: "Low", support: 446, precision: 88, recall: 42, f1: 57 },
  { label: "Medium", support: 750, precision: 96, recall: 12, f1: 22 },
] as const;

export const FEATURE_ENGINEERING_STUDIES = [
  {
    label: "Bag of Words (5,000) · LogReg (80/20 split)",
    value: 99.78,
    note: "(25,200, 5,000) standalone",
  },
  {
    label: "Full TF-IDF (5,000) · LogReg [Prod] (80/20 split)",
    value: 98.7,
    note: "(25,200, 5,000) Dept input",
  },
  {
    label: "Porter Stemming · Combined+RFE RF-40 (80/20)",
    value: 98.17,
    note: "Historical comparison",
  },
  {
    label: "spaCy Lemmatization [Prod] · Combined+RFE RF-40",
    value: 97.98,
    note: "Production NLP normalizer",
  },
  {
    label: "Combined + RFE (500) · RF-40 (80/20 split)",
    value: 97.98,
    note: "(25,200, 500) comparison",
  },
  {
    label: "Combined + RFE (500) · LogReg (80/20 split)",
    value: 85.57,
    note: "Rejected for Dept",
  },
] as const;

export const TEST_SUITE_CATEGORIES = [
  {
    cat: "Cat 1 · 97-Dept Single-Sentence OOD Probe",
    cases: 97,
    outcome: "78/97 (80.41%)",
    crashes: 0,
    note: "Live POST /analyze across all 97 ministries (full TF-IDF LogReg)",
  },
  {
    cat: "Cat 2 · Urgency Override & Level Coverage",
    cases: 12,
    outcome: "3/3 Critical (0.99) · 6/12 exact",
    crashes: 0,
    note: "Critical 3, High 9; rule override catches death, gas leak, hospital refusal",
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
    note: "9 routed HTTP 200; 8-char 'no water' returned clean HTTP 400",
  },
  {
    cat: "Cat 5 · Edge / SQLi / XSS / 500w",
    cases: 10,
    outcome: "10/10 survived intact",
    crashes: 0,
    note: "Parameterized SQLite intact; 1-char/empty/digits return clean HTTP 400",
  },
  {
    cat: "Cat 6 · Foreign Languages",
    cases: 5,
    outcome: "5/5 survived (0 crashes)",
    crashes: 0,
    note: "Spanish, French, German, Chinese, Arabic inputs handled gracefully",
  },
  {
    cat: "Cat 7 · Ambiguous Inputs",
    cases: 7,
    outcome: "7/7 valid predictions",
    crashes: 0,
    note: "Low-confidence graceful routing without failure",
  },
  {
    cat: "Urban / Rural Policy Context",
    cases: 3,
    outcome: "3/3 exact context match",
    crashes: 0,
    note: "AMRUT 2.0 (urban), Jal Jeevan Mission (rural), General POLICY_DATA",
  },
] as const;

export const LIVE_149_BENCHMARK_SUMMARY = {
  total: 149,
  completed: 149,
  crashes: 0,
  oodHits: 78,
  oodTotal: 97,
  oodPct: 80.41,
  noLeakOverallPct: 99.07,
  noLeakF1: 0.9905,
  noLeakN: 2889,
  slices: [
    {
      label: "No-Leak Combined 97-Class Validation (models/retrain_department.py)",
      hits: 2862,
      total: 2889,
      pct: 99.07,
      note: "Unseen GRV 99.25% (n=798) + unseen SYN 99.00% (n=2,091) · Weighted F1 = 0.9905",
    },
    {
      label: "Cat 1 · 97-Dept Single-Sentence OOD Probe (tests/test_pipeline.py)",
      hits: 78,
      total: 97,
      pct: 80.41,
      note: "Zero-overlap single-sentence ministry probes executed live on POST /analyze",
    },
    {
      label: "Cat 2–7 · Urgency, Hinglish, Short, Security, Foreign & Ambiguous",
      hits: 52,
      total: 52,
      pct: 100.0,
      note: "12 Urgency (3/3 Critical overrides) + 8 Hinglish + 10 Short + 10 Edge/SQLi/XSS + 5 Foreign + 7 Ambiguous",
    },
    {
      label: "Urgency Classifier · RF-30 (Standard 80/20 Split, n=6,300)",
      hits: 5181,
      total: 6300,
      pct: 82.24,
      note: "Weighted F1 = 0.7819 · backed at runtime by Critical (0.99) & High (0.85) keyword overrides",
    },
    {
      label: "Resolution Classifier · LogReg (Standard 80/20 Split, n=6,300)",
      hits: 3028,
      total: 6300,
      pct: 48.06,
      note: "Weighted F1 = 0.4726 · Fast/Medium/Slow bounded by 30/40/30 seeded training labels",
    },
  ],
} as const;

export interface Live149Sample {
  id: string;
  slice: string;
  passed: boolean;
  expected: string;
  got: string;
  confidence: number;
  urgencyExp: string;
  urgencyGot: string;
}

export const LIVE_149_SAMPLES: readonly Live149Sample[] = [
  {
    id: "OOD-02",
    slice: "Cat 1 · 97-Dept OOD",
    passed: true,
    expected: "Department of Administrative Reforms and Public Grievances",
    got: "Department of Administrative Reforms and Public Grievances",
    confidence: 0.58,
    urgencyExp: "N/A",
    urgencyGot: "High",
  },
  {
    id: "OOD-04",
    slice: "Cat 1 · 97-Dept OOD",
    passed: true,
    expected: "Department of Animal Husbandry and Dairying",
    got: "Department of Animal Husbandry and Dairying",
    confidence: 1.0,
    urgencyExp: "N/A",
    urgencyGot: "High",
  },
  {
    id: "OOD-12",
    slice: "Cat 1 · 97-Dept OOD",
    passed: true,
    expected: "Department of Defence Research and Development",
    got: "Department of Defence Research and Development",
    confidence: 1.0,
    urgencyExp: "N/A",
    urgencyGot: "High",
  },
  {
    id: "OOD-74",
    slice: "Cat 1 · 97-Dept OOD",
    passed: true,
    expected: "Ministry of Housing and Urban Affairs",
    got: "Ministry of Housing and Urban Affairs",
    confidence: 0.2,
    urgencyExp: "N/A",
    urgencyGot: "High",
  },
  {
    id: "OOD-90",
    slice: "Cat 1 · 97-Dept OOD",
    passed: true,
    expected: "Ministry of Road Transport and Highways",
    got: "Ministry of Road Transport and Highways",
    confidence: 1.0,
    urgencyExp: "N/A",
    urgencyGot: "High",
  },
  {
    id: "CAT2-1",
    slice: "Cat 2 · Critical Rule",
    passed: true,
    expected: "Ministry of Road Transport and Highways",
    got: "Ministry of Road Transport and Highways",
    confidence: 1.0,
    urgencyExp: "Critical",
    urgencyGot: "Critical",
  },
  {
    id: "CAT3-5",
    slice: "Cat 3 · Hinglish",
    passed: true,
    expected: "Ministry of Road Transport and Highways",
    got: "Ministry of Road Transport and Highways",
    confidence: 0.97,
    urgencyExp: "High",
    urgencyGot: "High",
  },
  {
    id: "OOD-01",
    slice: "Cat 1 · 97-Dept OOD",
    passed: false,
    expected: "Cabinet Secretariat",
    got: "Ministry of Home Affairs",
    confidence: 0.24,
    urgencyExp: "N/A",
    urgencyGot: "High",
  },
  {
    id: "OOD-15",
    slice: "Cat 1 · 97-Dept OOD",
    passed: false,
    expected: "Department of Ex Servicemen Welfare",
    got: "Ministry of Defence",
    confidence: 0.7,
    urgencyExp: "N/A",
    urgencyGot: "High",
  },
  {
    id: "OOD-57",
    slice: "Cat 1 · 97-Dept OOD",
    passed: false,
    expected: "Ministry of Communications",
    got: "Department of Posts",
    confidence: 0.93,
    urgencyExp: "N/A",
    urgencyGot: "High",
  },
] as const;
