# Civic Voice — Civic Complaint Intelligence System

**GitHub Repository:** **https://github.com/Shashank531/CIVIC-VOICE**

## Start the App

Install and start Docker Desktop (Windows/macOS) or Docker Engine with the Compose plugin (Linux). Then run from Command Prompt or a terminal:

```bash
git clone https://github.com/Shashank531/CIVIC-VOICE.git
cd CIVIC-VOICE
docker compose up --build -d
```

Open **http://localhost:8080**. The first build downloads dependencies and may take a few minutes. The frontend and API start together, and application data persists in a Docker volume.

Stop the app without deleting its data:

```bash
docker compose down
```

The app is available while the host computer is running. It is not automatically exposed to the public internet.

### Open the App on a Phone or Tablet

The app runs on the computer or server; a phone does not need to install or run Docker. To use it from a phone on the same Wi-Fi network:

1. Keep Docker Compose running on the host computer.
2. Find that computer's local IPv4 address:
   - Windows: run `ipconfig` and find the **IPv4 Address** under the connected Wi-Fi adapter.
   - macOS: run `ipconfig getifaddr en0`.
   - Linux: run `hostname -I`.
3. On the phone, open `http://<host-LAN-IP>:8080` in its browser. For example, use `http://192.168.1.25:8080` if that is the computer's address.

Do not use `localhost` on the phone; it refers to the phone itself. If the page does not load, confirm both devices are on the same Wi-Fi and allow Docker Desktop or port `8080` through the host's firewall on a private network. This method is local-network access only; public access requires a properly secured internet-facing host.

### Public Hosting Status

There is currently **no maintained public live URL** for the complete app. Vercel plus temporary tunnels, Render Free, and Oracle Cloud were tried or evaluated but did not provide a dependable deployment for the frontend, API, models, and persistent database together. The Vercel Git connection was disconnected. See the [hosting history and decision record](docs/HOSTING_HISTORY.md) for what was tested, what was only considered, and why each option was not selected.

### Local Development

Start the API in one terminal:

```bash
python -m uvicorn api.main:app --host 127.0.0.1 --port 8000
```

In another terminal:

```bash
npm install
npm run dev
```

Open **http://localhost:5173** on the host computer. Vite forwards `/api` requests to FastAPI running on the host computer.

For a mobile preview during development, start Vite with `npm run dev -- --host 0.0.0.0`, then open `http://<host-LAN-IP>:5173` on a phone connected to the same Wi-Fi. This exposes the development server to the local network while it is running.

An end-to-end **Natural Language Processing (NLP) + Feature Engineering + Machine Learning** grievance intelligence platform covering **97 Indian Central Ministries & Departments** (`CPGRAMS` base dataset + 97-department expansion).

Citizens type a complaint in plain English or Hinglish and immediately receive:
1. **Predicted Ministry / Department** (out of **97** classes) with confidence score
2. **Urgency Triage** (`Critical` / `High` / `Medium` / `Low`) combining ML with deterministic emergency keyword overrides
3. **Expected Resolution Window** (`Fast: 3–7 days` · `Medium: 8–30 days` · `Slow: 30+ days`)
4. **Context-Aware Government Policy Summary** (extracts the top 3 TF-IDF policy sentences across 97 charters, with urban/rural scheme awareness such as **AMRUT 2.0** vs **Jal Jeevan Mission**)
5. **Named Entities (`SpaCy NER`)** + personal Citizen Code dashboard, routing feedback, and per-user CSV export backed by SQLite

| Key Metric | Verified Value |
| :--- | :--- |
| **Self-hosted App** | `http://localhost:8080` (after starting Docker Compose) |
| **Departments Covered** | **97** Central Ministries & Departments |
| **Cleaned Corpus (`cpgrams_clean.csv`)** | **31,500** rows (`16,455` unique complaints) |
| **Department Classifier (TF-IDF Logistic Regression)** | **99.07%** no-leak validation (`n = 2,889` · `3.71 MB`) |
| **No-Leak Department Validation** | **99.25%** natural (`n = 798`) · **99.00%** synthetic (`n = 2,091`) |
| **Urgency Classifier (`RF-30, max_depth=10`)** | **82.24%** / `0.7819` F1 (standard 80/20 split, `n = 6,300` · `0.56 MB`) + rule override |
| **Resolution Classifier (`LogisticRegression`)** | **48.06%** / `0.4726` F1 (standard 80/20 split, `n = 6,300` · `3` pace classes) |
| **Phase 8 Pipeline Audit (`149` test cases)** | **0 API Crashes** |
| **Historical 500-Statement API Audit (previous RF-40 model)** | **432/500 (86.40%)** overall · **96.80%** unseen `GRV` (`242/250`) · **96.00%** unseen `SYN` (`144/150`) · **0** crashes |

Urgency and resolution scores are from the prior full-pipeline run; their models were not changed by this department-only retrain.

---

## App Screenshots

### Landing Experience (Light & Dark + 3D Scroll Story)

| Light Hero (with Benchmarks & GitHub CTAs) | Dark Hero |
| :---: | :---: |
| ![Landing Hero Light](screenshots/01-landing-hero-light.png) | ![Landing Hero Dark](screenshots/02-landing-hero-dark.png) |

| Problem Statement | Interactive 3D Courthouse Dome (04/04) |
| :---: | :---: |
| ![Problem Section](screenshots/03-landing-problem.png) | ![3D Story Dome](screenshots/04-landing-story-dome.png) |

| Live Answer Slip Preview | How the Pipeline Works |
| :---: | :---: |
| ![Answer Slip](screenshots/05-landing-answer-slip.png) | ![How It Works](screenshots/06-landing-how-it-works.png) |

| 97-Department Marquee | Live Try-It Widget | Crowd & Footer |
| :---: | :---: | :---: |
| ![Departments Marquee](screenshots/07-landing-departments.png) | ![Try It Section](screenshots/08-landing-try-it.png) | ![Crowd Footer](screenshots/09-landing-footer.png) |

---

## How to Use the Website (Page-by-Page Walkthrough)

### 1. Sign In with a Passwordless Citizen Code (`/sign-in`)
Enter your name and optional city to generate an instant short Citizen Code (e.g., `SHASH48`), or enter your existing code to restore your profile and complaint history.
![Citizen Code Login](screenshots/10-signin-page.png)

### 2. File & Analyze a Complaint (`/file`)
Write your grievance in plain English or Hinglish. The status bar confirms the live FastAPI ML backend (`97 Departments` online), and optional location is auto-detected via SpaCy NER if left blank.
![File Complaint Page](screenshots/11-file-complaint-page.png)

### 3. Inspect Full ML + Policy Results (`/results`)
Receive the routed department with confidence percentage, color-coded urgency badge, expected resolution timeframe, extracted named entities (`GPE`, `DATE`, `CARDINAL`), Citizens' Charter policy summary, PDF export, and a **1–5 star routing accuracy feedback** form.
![Results Page](screenshots/12-results-page.png)

### 4. Track History & Export Your CSV (`/dashboard`)
View personal stats, urgency breakdown bars, top routed ministries, edit your profile, search/filter or delete complaints, and download a **user-isolated CSV** (`GET /export/complaints.csv?user_code=...`).
![Citizen Dashboard](screenshots/13-dashboard-page.png)

### 5. Explore All 97 Ministries (`/departments`) & Technical Architecture (`/about`)
| 97 Searchable Central Ministries | About & Pipeline Overview |
| :---: | :---: |
| ![Departments Directory](screenshots/14-departments-page.png) | ![About Page](screenshots/15-about-page.png) |

### 6. Interactive 3D & Data Visualization Suite (`/analytics`)
Explore interactive Three.js 3D bar columns (`Model Accuracy`, `Feature Ablation`, `No-Leak & 149-Audit`) with floating live `%` & model labels, hoverable SVG donut charts (`Urgency`, `Resolution`, `Corpus Origin` / `80/20 Split` / `149-Case Audit`), feature-engineering comparisons, urgency per-class metrics, and the live 149-case API scorecard (`99.07%` no-leak · `78/97` OOD · `0` crashes).

| Analytics 3D Benchmark Stage (Light) | Analytics Full Charts & Metrics (Dark) |
| :---: | :---: |
| ![Analytics 3D Light](screenshots/16-analytics-3d-light.png) | ![Analytics Dark Mode](screenshots/17-analytics-charts-dark.png) |

### 7. Responsive Mobile Experience (`390×844`)
| Mobile Home (`/`) | Mobile Analytics (`/analytics`) |
| :---: | :---: |
| ![Mobile Landing](screenshots/18-mobile-landing.png) | ![Mobile Analytics](screenshots/19-mobile-analytics.png) |

---

## End-to-End Architecture

```mermaid
flowchart LR
    U["Citizen Browser"] -->|HTTP| WEB["Self-hosted Nginx + React/Vite frontend"]
    WEB -->|/api requests| API["FastAPI Backend (api/main.py)"]
    API --> NLP["NLP Pipeline (nlp/preprocessing.py): NLTK + Lazy SpaCy NER/POS/Lemma"]
    NLP -->|Full 5,000-feature TF-IDF| DEPT["Department LogisticRegression (97 classes)"]
    NLP --> FE["Feature Engineering (features/feature_engineering.py): TF-IDF + POS + NER + Urgency -> MinMaxScaler"]
    FE -->|Full 5,014 Features| URG["Urgency RF (30 trees, depth 10)"]
    FE -->|Full 5,014 Features| RES["Resolution LogisticRegression"]
    API -->|Checked Before ML| RULE["Emergency Keyword Override (CRITICAL 0.99 / HIGH 0.85)"]
    DEPT --> POL["Context-Aware Policy Summarizer (AMRUT 2.0 / Jal Jeevan / TF-IDF Top-3)"]
    API --> DB["SQLite (data/civic_voice.db) + Auto-Synced CSVs (users, user_complaints, feedback)"]
```

---

## How NLP & Feature Engineering Work

### 1. NLP Preprocessing (`nlp/preprocessing.py`)
Every complaint goes through a multi-stage linguistic pipeline supporting both English and code-mixed Hinglish:
- **Fast Startup Optimization:** Checks `nltk.data.find(...)` before downloading `punkt`, `stopwords`, `wordnet`, `averaged_perceptron_tagger`, and `punkt_tab`, eliminating startup network stalls.
- **Lazy-Cached SpaCy (`_get_nlp()`):** Loads `en_core_web_sm` once on the first request (`77.4 MB`) instead of at FastAPI module import.
- **Hinglish-Safe Cleaning:** Lowercases and removes English NLTK stopwords + punctuation while **preserving Hindi/Hinglish keywords** (`paani`, `sadak`, `bijli`, `nahi`, `band`, etc.).
- **Dual Normalization Benchmark:** Runs `PorterStemmer` (`0.9817`) vs SpaCy Lemmatization (`0.9798`); production preprocessing uses SpaCy lemmatization.
- **Linguistic Extraction:**
  - **POS Tags:** Noun, verb, adjective counts and ratios.
  - **Named Entity Recognition (`SpaCy NER`):** `GPE` (locations), `DATE` (timeframes), `CARDINAL` (numeric mentions), `ORG`, and `PERSON`.
  - **N-grams:** Bigrams and trigrams from cleaned tokens.

### 2. Feature Engineering (`features/feature_engineering.py`)
Three distinct feature representations were engineered and benchmarked:
1. **Set 1 — Bag of Words (`CountVectorizer`):** `max_features=5000`, `ngram_range=(1,2)`, `min_df=2` → `(25200, 5000)`
2. **Set 2 — TF-IDF (`TfidfVectorizer`):** `max_features=5000`, `ngram_range=(1,2)`, `sublinear_tf=True`, `min_df=2` → `(25200, 5000)`
3. **Set 3 — Combined Matrix + RFE Selection (`5,014` → `500` features):**
   - **Component A (`5,000`):** Sublinear TF-IDF vector
   - **Component B (`5`):** POS distribution (`noun_count`, `verb_count`, `adj_count`, `noun_ratio`, `verb_ratio`)
   - **Component C (`4`):** Binary NER flags (`has_location`, `has_person`, `has_org`, `has_date`)
   - **Component D (`5`):** Urgency signals (`numeric_count`, `sentence_count`, `avg_sentence_length`, `punctuation_density`, `TextBlob` polarity `sentiment_score`)
   - **Scaling & Selection:** Numeric features (B–D) are scaled via `MinMaxScaler`; Combined + RFE remains a benchmarked feature set. Production department routing uses the full TF-IDF vocabulary so local civic terms are not discarded by feature selection.

### 3. Context-Aware Policy Summarizer (`nlp/policy_summarizer.py`)
- Covers all **97** departments in `POLICY_DATA` (4–6 plain-English charter sentences per ministry).
- **Urban vs. Rural Context Awareness (`detect_context()`):** Uses word-boundary regex (`\b...\b`, preventing substring false triggers such as `"gram"` inside `"CPGRAMS"`) against `URBAN_INDICATORS` and `RURAL_INDICATORS` so urban water complaints route to **AMRUT 2.0** (`15–30 days`), rural village water routes to **Jal Jeevan Mission** (`30–60 days`), and general queries fall back cleanly to TF-IDF top-3 sentence extraction.

---

## Dataset Used (`data/`)

- **Base Corpus (`data/cpgrams_raw.csv`):** Real Indian citizen grievances from CPGRAMS (`pgportal.gov.in`) across `12` core ministries (`4,396` unique `GRV` complaints).
- **97-Department Expansion (`data/synthetic_complaints.csv` via `data/generate_synthetic.py`):** Expanded dataset (`15,030` unique synthetic texts) covering all `97` official CPGRAMS central ministries and departments, including 480 local-civic examples labeled to Housing and Urban Affairs.
- **Final Training Corpus (`data/cpgrams_clean.csv`):** **`31,500` rows × `5` columns** (`grievance_id`, `text`, `department`, `urgency`, `resolution`), `16,455` unique texts across `97` departments:
  - **Urgency Split:** `High`: `21,285` (`67.6%`) · `Critical`: `4,477` (`14.2%`) · `Medium`: `3,687` (`11.7%`) · `Low`: `2,051` (`6.5%`)
  - **Resolution Split:** `Medium (8–30d)`: `12,757` (`40.5%`) · `Fast (3–7d)`: `9,567` (`30.4%`) · `Slow (30+d)`: `9,176` (`29.1%`)
- **Runtime Storage (`data/civic_voice.db`):** SQLite (`users`, `complaints`, `complaint_feedback` with `ON DELETE CASCADE`) automatically mirrored on every write to `data/users.csv`, `data/user_complaints.csv`, and `data/feedback.csv`.

---

## Model Training, Optimization & Verified Accuracy Numbers

### 1. Core Model Benchmarks

| Task | Algorithm & Key Params | Accuracy | Weighted F1 | Artifact Size |
| :--- | :--- | :---: | :---: | :---: |
| **Department (97 classes)** | `LogisticRegression(max_iter=1000)` on full TF-IDF (`5,000`) | **99.07%** (no-leak unseen split, `n = 2,889`) | `0.9905` | `3.71 MB` |
| **Urgency (4 classes)** | `RandomForestClassifier(n_estimators=30, max_depth=10, min_samples_leaf=4, max_features="sqrt")` on Combined (`5,014`) | **82.24%** (standard 80/20 split, `n = 6,300`) | `0.7819` | `0.56 MB` (`protocol=4`) |
| **Resolution (3 classes)** | `LogisticRegression(max_iter=1000)` on Combined (`5,014`) | **48.06%** (standard 80/20 split, `n = 6,300`) | `0.4726` | `0.12 MB` |

### 2. Feature Set & Normalization Comparisons (`models/training_summary.txt`, standard 80/20 split, `n = 6,300`)

| Experiment | Input Shape | Accuracy (80/20 split) | Notes |
| :--- | :---: | :---: | :--- |
| **Set 1: Bag of Words (`LogisticRegression`)** | `(25200, 5000)` | **99.78%** | Baseline sparse counts |
| **Set 2: TF-IDF (`LogisticRegression`)** | `(25200, 5000)` | **98.70%** | Deployed department model; sublinear TF unigrams + bigrams |
| **Set 3: Combined + RFE (`LogisticRegression`)** | `(25200, 500)` | **85.57%** | Linear baseline on 500 features (comparison only) |
| **Set 3: Combined + RFE (`RandomForestClassifier`)** | `(25200, 500)` | **97.98%** | Historical comparison; not the deployed department model |
| **Stemming (`PorterStemmer`, `RandomForestClassifier`)** | `(25200, 500)` | `98.17%` | Historical Combined + RFE comparison baseline |
| **Lemmatization (`SpaCy`, `RandomForestClassifier`)** | `(25200, 500)` | **97.98%** | Historical Combined + RFE comparison; spaCy chosen for production |

### 3. Urgency Per-Class Metrics (`n_test = 6,300`) & Emergency Rule Override

| Urgency Class | Support | Precision | Recall | F1-Score | Live Rule Safeguard (`api/main.py`) |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Critical** | `941` | `1.00` | `0.79` | `0.89` | `CRITICAL_URGENCY_KEYWORDS` (`death`, `gas leak`, `fire`, `collapse`, `hospital refusing emergency`, etc.) → forces `Critical (0.99)` |
| **High** | `4,163` | `0.79` | `1.00` | `0.88` | `HIGH_URGENCY_KEYWORDS` (`60 days`, `90 days`, `6 months`, `1 year`, `elderly`, `widow`, `cancer patient`, etc.) → forces `High (0.85)` |
| **Low** | `446` | `0.88` | `0.42` | `0.57` | Handled by ML (`urgency_override: false`) |
| **Medium** | `750` | `0.96` | `0.12` | `0.22` | Handled by ML (`urgency_override: false`) |

### 4. Anti-Leak Validation (`models/retrain_department.py`)
- **Held-Out Original Natural Language (`12` core ministries, `n = 798`):** **99.25%** (`Weighted F1 = 0.9921`)
- **Held-Out Unique Synthetic (`85` remaining departments, `n = 2,091`):** **99.00%** (`Weighted F1 = 0.9899`)
- **Combined 97-Class Unseen Test Set (`n = 2,889`):** **99.07%** (`Weighted F1 = 0.9905`)

### 5. Phase 8 End-to-End API Verification (`tests/test_pipeline.py` · 149 Cases · 0 Crashes)

| Verification Category | Cases | Result | Highlights |
| :--- | :---: | :---: | :--- |
| **Cat 1 — 97-Department Single-Sentence Probe** | `97` | **`78/97 (80.41%)`** | Current 480-example retrain; local-civic probes checked separately |
| **Cat 2 — Emergency Urgency Override** | `12` | **`3/3` Critical (`0.99`)** | Caught fatal pothole, gas leak & refused emergency care |
| **Cat 3 — Code-Mixed Hinglish** | `8` | **`8/8` valid** | Hindi words preserved cleanly |
| **Cat 4 — Short Inputs** | `10` | **`10/10` handled** | Graceful routing without failure |
| **Cat 5 — Edge Cases / SQLi / XSS / 500w** | `10` | **`10/10` survived** | SQLite intact; `1`-char input rejected cleanly with HTTP `400` |
| **Cat 6 — Foreign Languages** | `5` | **`5/5` survived** | Spanish, French, German, Chinese, Arabic |
| **Cat 7 — Ambiguous Inputs** | `7` | **`7/7` valid** | Graceful low-confidence fallback |
| **Urban/Rural Policy Context Check** | `3` | **`3/3` passed** | Urban water → `AMRUT 2.0`; Rural → `Jal Jeevan Mission`; General → `POLICY_DATA` |

### 6. Historical 500-Statement Live End-to-End API Benchmark (`tests/test_500.py` · 0 Crashes)

These benchmark results were measured with the previous RF-40 department model and are not current-model scores.

| Slice | Cases | Measured Result | Latency / Notes |
| :--- | :---: | :---: | :--- |
| **Total Live Requests (`POST /analyze`)** | `500` | **`432/500 (86.40%)`** (`Weighted F1 = 0.8520`) | `500/500` HTTP `200`, `0` crashes (`avg 173.2 ms` · `p95 261.7 ms`) |
| **Held-Out Original Natural CPGRAMS (`GRV`)** | `250` | **`242/250 (96.80%)`** | Unseen citizen grievances tested live |
| **Held-Out Unique Synthetic (`SYN`)** | `150` | **`144/150 (96.00%)`** | Non-overlapping 97-ministry test sentences |
| **97-Dept Hand-Crafted OOD Probes** | `97` | **`45/97 (46.39%)`** | One-sentence zero-overlap probes (previous RF-40 model) |
| **Urgency Match (`labeled n=402`)** | `402` | **`289/402 (71.89%)`** | Live `RF-30` + keyword emergency override |
| **Resolution Window Match (`n=400`)** | `400` | **`164/400 (41.00%)`** | `Fast` / `Medium` / `Slow` turnaround prediction |
| **Context & Override Sanity Checks** | `3` | **Urban AMRUT 2.0 `1/1` · Emergency `1/2`** | Gas leak triggered `Critical (0.99)`; `2 months` below `60 days` rule threshold |

### 7. Current Model Artifacts
- `department_classifier.pkl`: full-vocabulary TF-IDF Logistic Regression, **`3.71 MB`**.
- `urgency_classifier.pkl`: **`0.56 MB`** (30-tree Random Forest, `max_depth=10`).
- Earlier RF model compression and runtime-memory measurements are historical and do not describe the current department classifier.

---

## Documentation

See full project docs in [`docs/`](docs/README.md) and printable Capstone reports in `reports/`:
- [docs/STUDENT_PROJECT_GUIDE.md](docs/STUDENT_PROJECT_GUIDE.md) · [docs/HOSTING_HISTORY.md](docs/HOSTING_HISTORY.md) · [docs/PHASE_TRACKER.md](docs/PHASE_TRACKER.md) · [docs/VIVA_PREP.md](docs/VIVA_PREP.md) · [docs/SETUP.md](docs/SETUP.md) · [docs/API_DOCS.md](docs/API_DOCS.md) · [docs/MODEL_DETAILS.md](docs/MODEL_DETAILS.md) · [docs/FEATURE_ENGINEERING.md](docs/FEATURE_ENGINEERING.md) · [docs/DATASET.md](docs/DATASET.md) · [docs/NLP_PIPELINE.md](docs/NLP_PIPELINE.md)
- Capstone PDF & HTML reports: [`reports/CIVIC_VOICE_Feature_Engineering_Dataset_Report.pdf`](reports/CIVIC_VOICE_Feature_Engineering_Dataset_Report.pdf) · [`reports/CIVIC_VOICE_NLP_Pipeline_Dataset_Report.pdf`](reports/CIVIC_VOICE_NLP_Pipeline_Dataset_Report.pdf) · [`reports/CIVIC_VOICE_Complete_Project_Report.pdf`](reports/CIVIC_VOICE_Complete_Project_Report.pdf)
