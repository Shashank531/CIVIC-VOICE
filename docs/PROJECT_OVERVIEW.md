# Project Overview

For a student-oriented explanation of the dataset, NLP, feature engineering,
training, evaluation, and prediction flow, see [STUDENT_PROJECT_GUIDE.md](./STUDENT_PROJECT_GUIDE.md).

## Problem Statement
When an Indian citizen files a complaint on a government portal, they face a complete black box:
- They don't know which ministry or department will handle it
- They don't know how seriously it's being treated
- They don't know how long it will take
- They don't know what the relevant government policy says

## Our Solution
**Civic Voice** is an end-to-end NLP + Machine Learning civic complaint intelligence platform where citizens submit complaints in plain English or Hinglish and immediately receive:
1. **Department Routing** — one of **97** central ministries/departments with confidence score
2. **Urgency Triage** — `Low` / `Medium` / `High` / `Critical` (ML model + rule-based emergency keyword override layer)
3. **Resolution Timeline** — `Fast` (`3-7 days`) / `Medium` (`8-30 days`) / `Slow` (`30+ days`)
4. **Context-Aware Policy Summary** — extractive TF-IDF policy summary across all 97 departments, plus urban/rural scheme awareness (e.g., **AMRUT 2.0** for urban water vs **Jal Jeevan Mission** for rural water)
5. **Citizen Portal & Persistence** — passwordless Citizen Code login (`SHASH48`), personal complaint dashboard, routing feedback, and per-user CSV export backed by SQLite + auto-synced CSVs

## Primary User
Citizens filing complaints or tracking their grievances without technical knowledge.

## Architecture & How It Works
1. Citizen signs in with a short Citizen Code (`localStorage` + `users` table) and submits a complaint on `/file`.
2. **NLP Pipeline (`nlp/preprocessing.py`):** Tokenization, stopword removal (keeping Hindi words), SpaCy lemmatization (lazy-cached `_get_nlp()`), POS tagging, NER (`GPE`, `PERSON`, `ORG`, `DATE`, `CARDINAL`), and N-grams.
3. **Feature Engineering (`features/feature_engineering.py`):** Department production routing uses full 5,000-feature TF-IDF. Urgency and Resolution use a combined 5,014-feature matrix (TF-IDF + 5 POS features + 4 NER flags + 5 urgency signals; numeric features are scaled). RFE reduces the combined matrix to 500 features only for comparison experiments; it is not used by the production Department model.
4. **ML + Rule Layer (`api/main.py`):**
   - `CRITICAL` / `HIGH` emergency keywords checked first (`urgency_override: true/false`), falling back to `urgency_classifier.pkl`.
   - `department_classifier.pkl` predicts across 97 classes; `resolution_classifier.pkl` predicts timeframe.
5. **Policy Summarizer (`nlp/policy_summarizer.py`):** `detect_context()` checks urban/rural indicators for `URBAN_POLICY_VARIANTS` first, else extracts the top 3 TF-IDF-scored sentences from `POLICY_DATA`.
6. **Storage (`api/database.py`):** Saves complaints and feedback to SQLite (`data/civic_voice.db`) and keeps `users.csv`, `user_complaints.csv`, and `feedback.csv` automatically in sync.

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router, Three.js / React Three Fiber, GSAP, Lenis, Framer Motion — served by Nginx in the self-hosted Compose setup
- **Backend:** FastAPI, Uvicorn, SQLite, NLTK, SpaCy (`en_core_web_sm`), Scikit-learn, TextBlob — available through the frontend's `/api` reverse-proxy route
- **Self-hosting:** Run `docker compose up --build -d` and open `http://localhost:8080`; the SQLite data is persisted in a named Docker volume. This is not a public URL; see [HOSTING_HISTORY.md](./HOSTING_HISTORY.md) for the deployment decision and previous hosting attempts.
