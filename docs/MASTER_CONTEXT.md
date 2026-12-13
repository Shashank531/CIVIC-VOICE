# Civic Complaint Intelligence System — Master Context File

---

## Project Summary
**Civic Voice** is a self-hosted full-stack Feature Engineering + NLP civic grievance intelligence web platform covering **97** Indian Central Ministries & Departments (`CPGRAMS` base corpus + `97`-department synthetic expansion).

## Current Hosting Status
- No maintained public live URL is available for the complete app; the Vercel Git connection was disconnected.
- The supported setup is the root Docker Compose stack (`compose.yaml`) with Nginx, FastAPI, and a persistent SQLite volume. It is reachable locally or on the same LAN, not automatically from the public internet.
- The Compose runtime had not yet been verified in the earlier coding environment because Docker was unavailable there.
- See [HOSTING_HISTORY.md](./HOSTING_HISTORY.md) for the full list and outcome of the hosting attempts and evaluations.

## Core Outputs per Complaint
1. **Department (`97` classes):** Predicted by `LogisticRegression(max_iter=1000)` (`3.71 MB`) on the full `5,000`-feature TF-IDF vocabulary (`99.07%` accuracy / `0.9905` weighted F1 on clean no-leak validation, `n = 2,889`).
2. **Urgency (`Low` / `Medium` / `High` / `Critical`):** Hybrid rule + ML prediction — `CRITICAL_URGENCY_KEYWORDS` (`0.99`) and `HIGH_URGENCY_KEYWORDS` (`0.85`) checked first (`urgency_override: true/false`), else `RandomForestClassifier` (`n_estimators=30, max_depth=10`, `0.56 MB`, `82.24%` accuracy / `0.7819` weighted F1 on standard 80/20 split, `n = 6,300`) over the `5,014`-feature Combined matrix.
3. **Resolution Timeline (`Fast` / `Medium` / `Slow`):** `LogisticRegression(max_iter=1000)` (`0.12 MB`, `48.06%` accuracy / `0.4726` weighted F1 on standard 80/20 split, `n = 6,300`) over the `5,014`-feature Combined matrix, mapped to `Expected in 3-7 days`, `8-30 days`, or `30+ days`.
4. **Policy Summary (`nlp/policy_summarizer.py`):** Urban/rural context detection (`detect_context()` → `URBAN_POLICY_VARIANTS` e.g. **AMRUT 2.0** vs **Jal Jeevan Mission**) + TF-IDF top-3 sentence extraction across all `97` `POLICY_DATA` entries.
5. **Named Entities (`SpaCy NER`):** Locations (`GPE`), dates (`DATE`), and numeric mentions (`CARDINAL`).

---

## Tech Stack
| Layer | Technology |
|-------|------------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, Three.js (`@react-three/fiber`), GSAP, Lenis, Framer Motion |
| Backend | FastAPI + Uvicorn (`api/main.py`) |
| Database | SQLite (`data/civic_voice.db` via `data/schema.sql`) + live CSV sync (`users.csv`, `user_complaints.csv`, `feedback.csv`) |
| NLP | NLTK (`word_tokenize`, `stopwords`, `PorterStemmer`, `ngrams`) + lazy-cached SpaCy (`en_core_web_sm` via `_get_nlp()`) |
| ML / FE | Scikit-learn (`CountVectorizer`, `TfidfVectorizer`, `MinMaxScaler`, `RFE`, `RandomForestClassifier`, `LogisticRegression`), TextBlob |
| Deployment | Docker Compose (`compose.yaml`): Nginx-served React frontend + FastAPI API, with SQLite persisted in a Docker volume |

---

## Frontend Pages (`src/App.tsx`)
- `/` — Landing experience (Hero, Problem, 3D Scroll Story, Answer Slip, How It Works, Departments Marquee, Interactive Try-It widget, Crowd Footer, persistent Audio Control, Light/Dark theme)
- `/sign-in` — Passwordless Citizen Code sign-in / registration (e.g., `SHASH48`)
- `/file` — Complaint submission form + live ML backend status check
- `/results` — Department + confidence, Urgency + override badge, Resolution timeframe, Policy summary, Extracted entities, Feedback submission (`1–5` rating + department correction)
- `/dashboard` — Citizen stats, urgency breakdown, top departments chart, profile edit, complaint search/delete, per-user CSV export
- `/departments` — Searchable directory of all **97** ministries/departments
- `/about` — Architecture & pipeline overview

---

## API Endpoints (`api/main.py`)
- `POST /analyze` — Run full NLP + ML + rule override + context-aware policy pipeline & save to SQLite
- `POST /auth/login`, `GET /auth/me/{user_code}`, `PUT /auth/profile/{user_code}`
- `GET /complaints/user/{user_code}`, `GET /complaints/detail/{complaint_ref}`, `POST /complaints/{complaint_ref}/feedback`, `DELETE /complaints/{complaint_ref}`
- `GET /export/complaints.csv?user_code=...` — Per-user CSV export
- `GET /departments` — All `97` departments
- `GET /health` — Server & loaded model health status

---

## Phase Completion Status
- **Phases 0–8:** ✅ **Complete** (Data, NLP, FE, Models, Policy Summarizer, FastAPI+SQLite API, Frontend+3D+Auth+Dashboard, 97-Department Expansion, Testing + Urgency/Leak/Urban-Rural Fixes)
- **Phase 9:** Self-hosted Docker Compose setup (frontend + API + persistent SQLite volume; Docker runtime verification remains to be done on a Docker-enabled machine)
- **Phase 10:** 🔄 Documentation synced in `docs/` (`PHASE_TRACKER.md`, `MODEL_DETAILS.md`, `FEATURE_ENGINEERING.md`, `API_DOCS.md`, `DATASET.md`, `NLP_PIPELINE.md`, `PROJECT_OVERVIEW.md`, `SETUP.md`, `HOSTING_HISTORY.md`, `README.md`)
