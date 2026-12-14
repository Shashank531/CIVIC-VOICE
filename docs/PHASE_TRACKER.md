# Civic Complaint Intelligence System — Phase Tracker
# HOW TO USE: After completing each step, mark it [x] and save this file.
# Self-hosted deployment: Docker Compose frontend + FastAPI + persistent SQLite volume

Current deployment status and the record of Vercel, tunnel, Render, Oracle, and Cloudflare attempts are documented in [HOSTING_HISTORY.md](./HOSTING_HISTORY.md). There is no maintained public live URL; Compose runtime verification remains pending on a Docker-enabled machine.

---

## 📌 Important Context
- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS + Framer Motion + GSAP + Lenis + Three.js (`src/` in repo root)
- **Pages (`src/pages/`):** `/`, `/sign-in` (`SignInPage`), `/file` (`FileComplaintPage`), `/results` (`ResultsPage`), `/dashboard` (`DashboardPage`), `/departments` (`DepartmentsPage`), `/analytics` (`AnalyticsPage`), `/about` (`AboutPage`)
- **Backend (`api/`):** FastAPI (`api/main.py`) + SQLite persistence & CSV auto-sync (`api/database.py`)
- **ML & NLP:** `nlp/preprocessing.py` (lazy-cached SpaCy `en_core_web_sm` + NLTK), `nlp/policy_summarizer.py` (97 departments + urban/rural context variants), `features/feature_engineering.py`, `models/train_models.py`, `models/retrain_department.py`
- **Database:** `data/civic_voice.db` (`users`, `complaints`, `complaint_feedback`) auto-mirrored to `data/users.csv`, `data/user_complaints.csv`, `data/feedback.csv`

---

## Final Folder Structure
```text
Civic Voice - Final - Capstone Project/  (GitHub: Shashank531/CIVIC-VOICE)
├── src/                             ← React + Vite + Three.js frontend
│   ├── components/                  ← Hero, Story, AnswerSlip, TryIt, Departments, Audio, Three.js
│   ├── context/                     ← AuthContext (Citizen Code), ThemeContext
│   ├── pages/                       ← SignIn, FileComplaint, Results, Dashboard, Departments, Analytics, About
│   ├── lib/api.ts                   ← Uses same-origin /api by default
│   └── data/departments.ts
├── api/                             ← FastAPI backend & SQLite database layer
│   ├── main.py                      ← Endpoints + urgency keyword override + model loading
│   └── database.py                  ← SQLite CRUD + CSV auto-sync
├── nlp/
│   ├── preprocessing.py             ← NLTK + lazy-cached SpaCy (_get_nlp)
│   └── policy_summarizer.py         ← 97-dept POLICY_DATA + URBAN_POLICY_VARIANTS (AMRUT 2.0 / JJM)
├── features/
│   └── feature_engineering.py       ← BoW, TF-IDF, POS, NER, Urgency signals, MinMax, RFE (500)
├── models/
│   ├── train_models.py              ← Full training pipeline (TF-IDF Dept LR + 30-tree depth-10 Urgency + Resolution LR)
│   ├── retrain_department.py        ← Clean no-leak split verification script
│   ├── training_summary.txt
│   └── *.pkl                        ← 7 serialized models/vectorizers (~5.17 MB total)
├── data/
│   ├── cpgrams_clean.csv            ← 31,500 rows across 97 departments
│   ├── synthetic_complaints.csv     ← Synthetic template dataset
│   ├── generate_synthetic.py
│   ├── schema.sql                   ← SQLite schema (users, complaints, complaint_feedback)
│   ├── civic_voice.db               ← Runtime SQLite DB
│   └── users.csv / user_complaints.csv / feedback.csv
├── tests/
│   ├── test_pipeline.py             ← 149-complaint 7-category end-to-end test suite
│   └── test_results.txt
├── docs/                            ← Complete technical & viva documentation
├── reports/                         ← Capstone HTML & Times New Roman PDF reports (4 / 4 / 5 pages)
├── Dockerfile / Dockerfile.web      ← Backend and frontend container build specs
├── compose.yaml / nginx.conf        ← Self-hosted frontend/API routing and persistent data
└── requirements.txt
```

---

## ⚙️ Phase 0 — Project Setup
- [x] Frontend template configured (React + TypeScript + Vite + Tailwind + Three.js + GSAP)
- [x] GitHub repo created (`Shashank531/CIVIC-VOICE`)
- [x] Added backend folders in repo (`api/`, `nlp/`, `features/`, `models/`, `data/`, `tests/`, `docs/`)
- [x] Created `requirements.txt` in root
- [x] Installed Python & Node dependencies
- [x] Added React Router (`src/App.tsx`) & `src/lib/api.ts`
- [x] Added Citizen Code auth & persistent storage (`api/database.py`, `data/schema.sql`, `AuthContext.tsx`)

**Status:** ✅ Complete

---

## 📊 Phase 1 — Data Preparation
- [x] Downloaded CPGRAMS dataset (`cpgrams_raw.csv`)
- [x] Cleaned nulls and duplicates
- [x] Mapped core categories to official central ministry names
- [x] Created urgency labels (`Critical` / `High` / `Medium` / `Low`) and resolution labels (`Fast` / `Medium` / `Slow`)
- [x] Generated and merged 97-department synthetic & augmented corpus (`data/generate_synthetic.py`) → **31,500 rows across 97 departments** in `data/cpgrams_clean.csv`

**Status:** ✅ Complete

---

## 🔤 Phase 2 — NLP Pipeline
- [x] `nlp/preprocessing.py` — NLTK `word_tokenize`, lowercasing, stopword removal (preserving Hinglish tokens)
- [x] Stemming (`PorterStemmer`) and Lemmatization (SpaCy `en_core_web_sm`)
- [x] POS tagging and Named Entity Recognition (`GPE`, `PERSON`, `ORG`, `DATE`, `CARDINAL`)
- [x] Bigram & Trigram extraction (`nltk.ngrams`)
- [x] `preprocess()`, `compare_preprocessing()`, `batch_preprocess()`
- [x] Lazy-loaded SpaCy cache (`_get_nlp()`) + conditional `nltk.data.find()` startup check (fast startup, no redundant network stalls)

**Status:** ✅ Complete

---

## 🔢 Phase 3 — Feature Engineering
- [x] `features/feature_engineering.py`
- [x] Feature Set 1 — Bag of Words (`CountVectorizer`, `max_features=5000`, `ngram_range=(1,2)`) → `0.9965` *(early Phase 3 run; latest standard 80/20 summary: `0.9978`)*
- [x] Feature Set 2 — TF-IDF (`TfidfVectorizer`, `max_features=5000`, `sublinear_tf=True`) → `0.9875` *(early Phase 3 run; latest standard 80/20 summary: `0.9870`)*
- [x] Feature Set 3 — Combined + RFE (500 features, comparison experiment only; production Department uses full TF-IDF):
  - [x] TF-IDF (5000) + POS distribution (5) + NER flags (4) + Urgency signals (5)
  - [x] `MinMaxScaler` scaling + `RFE` selection to top 500 features
  - [x] Batched SpaCy `_prewarm_cache()` optimization
- [x] Saved `bow_vectorizer.pkl`, `tfidf_vectorizer.pkl`, `scaler.pkl`, `rfe_selector.pkl`

**Status:** ✅ Complete

---

## 🤖 Phase 4 — Model Training *(Historical Milestone Log; current deployed specs are in `MODEL_DETAILS.md`)*
- [x] `models/train_models.py` (31,500 rows, 80/20 stratified split: 25,200 train / 6,300 test)
- [x] Historical Phase 4 Department Classifier — `RandomForestClassifier` (`n_estimators=40, random_state=42`, `compress=3`, **11.96 MB**) → `0.9840` *(superseded by current full-TF-IDF `LogisticRegression`, `3.71 MB`, `0.9907` no-leak validation, `n = 2,889`)*
- [x] Initial no-leak split verification (`models/retrain_department.py`, prior run `n=2971` accuracy `0.9552`; current 480-civic retrain scores `0.9907` / `0.9905 F1` on `n = 2,889`)
- [x] Urgency Classifier — `RandomForestClassifier` (`n_estimators=30, max_depth=10, min_samples_leaf=4, max_features="sqrt"`, `protocol=4`, current `0.56 MB`, `0.8224` / `0.7819 F1` on standard 80/20 split; early Phase 4 run was `0.51 MB` / `0.8340`)
- [x] Resolution Classifier — `LogisticRegression(max_iter=1000)` → current `0.4806` / `0.4726 F1` on standard 80/20 split *(early Phase 4 run was `0.4811`)*
- [x] Logged Stemming vs Lemmatization comparison & saved `models/training_summary.txt` (current summary: `0.9817` vs `0.9798`)

**Status:** ✅ Complete

---

## 📄 Phase 5 — Policy Summarizer
- [x] `nlp/policy_summarizer.py` expanded from 12 to **all 97 departments** in `POLICY_DATA`
- [x] `tokenize_sentences()`, `summarize_policy(department, complaint_text="")`, `batch_summarize()`
- [x] Added urban/rural context awareness (`URBAN_INDICATORS`, `RURAL_INDICATORS`, `detect_context()`, `URBAN_POLICY_VARIANTS`) so urban water routes to **AMRUT 2.0** and rural water routes to **Jal Jeevan Mission**

**Status:** ✅ Complete

---

## 🔌 Phase 6 — Backend API & Persistence
- [x] FastAPI app (`api/main.py`) with CORS (`allow_origins=["*"]`) and `PORT` env support
- [x] `POST /analyze` with rule-based `CRITICAL` (`0.99`) / `HIGH` (`0.85`) urgency keyword override (`urgency_override: true/false`), entity extraction, context-aware policy summary, and DB save
- [x] Citizen Code Auth endpoints: `POST /auth/login`, `GET /auth/me/{user_code}`, `PUT /auth/profile/{user_code}`
- [x] Complaint & Feedback endpoints: `GET /complaints/user/{user_code}`, `GET /complaints/detail/{complaint_ref}`, `POST /complaints/{complaint_ref}/feedback`, `DELETE /complaints/{complaint_ref}`
- [x] Per-user CSV export: `GET /export/complaints.csv?user_code=...` (strictly scoped by `user_code`)
- [x] Discovery & health endpoints: `GET /departments` (97 departments), `GET /health`
- [x] SQLite (`data/civic_voice.db`) + automatic CSV mirroring (`users.csv`, `user_complaints.csv`, `feedback.csv`)

**Status:** ✅ Complete

---

## 🌐 Phase 7 — Frontend Pages & UX Polish
- [x] Routing in `src/App.tsx`: `/`, `/sign-in`, `/file`, `/results`, `/dashboard`, `/departments`, `/about`
- [x] Interactive landing page with 3D Three.js particle/paper dome (improved visibility of red stamp checkmark), audio controller (persistent mute/unmute across all routes), and dark/light themes
- [x] `SignInPage.tsx` (simple Citizen Code login & registration)
- [x] `FileComplaintPage.tsx` (cleaned UI — quick-test chips removed, live ML backend status banner)
- [x] `ResultsPage.tsx` (department + confidence, urgency badge + override status, resolution window, entities, policy summary, feedback widget)
- [x] `DashboardPage.tsx` (personal stats, urgency breakdown, department chart, editable profile, complaint search/delete, per-user CSV export)
- [x] `DepartmentsPage.tsx` & `AboutPage.tsx`

**Status:** ✅ Complete

---

## 🌍 Universality Phase (97-Department Expansion)
- [x] Generated synthetic + augmented coverage across all **97** CPGRAMS central ministries & departments (`data/generate_synthetic.py`, `data/synthetic_complaints.csv`, `data/cpgrams_clean.csv`)
- [x] Retrained classifiers on 97 classes
- [x] Expanded `POLICY_DATA` in `nlp/policy_summarizer.py` to all **97** departments
- [x] Verified `GET /departments` returns all **97** departments

**Status:** ✅ Complete

---

## 🧪 Phase 8 — Testing & Quality Fixes
- [x] Created & ran `tests/test_pipeline.py` (149 test cases across 7 categories — 0 API crashes)
- [x] **Fix 1:** Added `CRITICAL_URGENCY_KEYWORDS` & `HIGH_URGENCY_KEYWORDS` override layer in `api/main.py` (`3/3` critical emergencies hit `Critical 0.99`)
- [x] **Fix 2:** Validated no-leak train/test split (`models/retrain_department.py`); the then-current Category 1 result was `55/97 (56.70%)`. The expanded 480-example local-civic retrain currently scores `78/97 (80.41%)`.
- [x] **Fix 3:** Added urban/rural `detect_context()` (`AMRUT 2.0` vs `Jal Jeevan Mission`) and verified live (`Test A / B / C`)

**Status:** ✅ Complete

---

## 🚀 Phase 9 — Self-Hosted Deployment
- [x] Kept compact model artifacts (currently `department_classifier.pkl` **3.71 MB** `LogisticRegression`, `urgency_classifier.pkl` **0.56 MB** `RF-30`; earlier `RF-40` was **11.96 MB**) and lazy-loaded SpaCy
- [x] Added Docker Compose services for the React frontend and FastAPI backend, with SQLite persisted in a named volume
- [x] Routed frontend API calls through same-origin `/api` using Nginx in the self-hosted setup and Vite during local development
- [x] Documented the public-hosting attempts, outcomes, and current self-hosting decision in `docs/HOSTING_HISTORY.md`
- [ ] Build and run the Compose stack on a machine with Docker installed

**Status:** Configuration complete; container startup verification pending.

---

## 📝 Phase 10 — Documentation & Viva Prep
- [x] Filled verified accuracy metrics in `docs/MODEL_DETAILS.md`
- [x] Filled verified feature comparison table in `docs/FEATURE_ENGINEERING.md`
- [x] Updated `docs/PHASE_TRACKER.md`, `docs/API_DOCS.md`, `docs/DATASET.md`, `docs/NLP_PIPELINE.md`, `docs/PROJECT_OVERVIEW.md`, `docs/SETUP.md`, `docs/MASTER_CONTEXT.md`, `docs/README.md`
- [x] Prepare final project report & viva Q&A slides / cheat sheet (`docs/VIVA_PREP.md`)

**Status:** ✅ Complete

---

## Overall Progress
- Phase 0 — Project Setup: ✅ Complete
- Phase 1 — Data Preparation: ✅ Complete
- Phase 2 — NLP Pipeline: ✅ Complete
- Phase 3 — Feature Engineering: ✅ Complete
- Phase 4 — Model Training: ✅ Complete
- Phase 5 — Policy Summarizer: ✅ Complete
- Phase 6 — Backend API & Database: ✅ Complete
- Phase 7 — Frontend Pages & UX: ✅ Complete
- Universality Phase (97 Departments): ✅ Complete
- Phase 8 — Testing & Fixes: ✅ Complete
- Phase 9 — Self-Hosted Deployment: Configuration complete; runtime verification pending
- Phase 10 — Documentation & Viva Prep: ✅ Complete
