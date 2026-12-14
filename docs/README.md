# Civic Complaint Intelligence System (`Civic Voice`)

An end-to-end NLP & Machine Learning web application where citizens submit grievances in plain English or Hinglish and instantly receive:
- **Department Routing** across **97** Indian Central Ministries & Departments
- **Urgency Classification** (`Critical` / `High` / `Medium` / `Low`) combining ML with emergency keyword overrides
- **Expected Resolution Window** (`Fast`: `3-7 days`, `Medium`: `8-30 days`, `Slow`: `30+ days`)
- **Context-Aware Policy Summary** across all 97 departments (with urban/rural awareness such as **AMRUT 2.0** vs **Jal Jeevan Mission**)
- **Citizen Dashboard & Persistence** via short Citizen Code login, feedback logging, and per-user CSV export

## Built With
- **ML & NLP:** Python 3.11, NLTK, SpaCy (`en_core_web_sm`), Scikit-learn (`RandomForestClassifier`, `LogisticRegression`, `RFE`), TextBlob, Pandas, NumPy
- **Backend & Storage:** FastAPI, Uvicorn, SQLite (`data/civic_voice.db`) + auto-synced CSV exports
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Three.js / R3F, GSAP, Lenis, Framer Motion
- **Self-hosting:** Docker Compose serves the frontend and API together; SQLite data persists in a named volume.

## Folder Structure
```text
├── api/           # FastAPI endpoints (main.py) & SQLite+CSV layer (database.py)
├── nlp/           # Preprocessing pipeline (preprocessing.py) & policy summarizer (policy_summarizer.py)
├── features/      # BoW, TF-IDF, POS, NER, Urgency features & RFE selection
├── models/        # Training scripts (train_models.py, retrain_department.py) & .pkl artifacts
├── data/          # CPGRAMS + synthetic datasets, SQLite schema/DB & synced CSVs
├── tests/         # 149-case end-to-end API pipeline test suite
├── docs/          # Technical documentation & PHASE_TRACKER.md
├── reports/       # Capstone HTML & Times New Roman PDF reports
└── src/           # React + Vite + Three.js frontend application
```

## Docs Index
- [HOSTING_HISTORY.md](./HOSTING_HISTORY.md) — attempted public hosting methods, outcomes, and current deployment decision
- [SETUP.md](./SETUP.md) — self-hosting, local development, and phone-on-the-same-Wi-Fi access
- [PHASE_TRACKER.md](./PHASE_TRACKER.md)
- [PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md)
- [DATASET.md](./DATASET.md)
- [NLP_PIPELINE.md](./NLP_PIPELINE.md)
- [FEATURE_ENGINEERING.md](./FEATURE_ENGINEERING.md)
- [MODEL_DETAILS.md](./MODEL_DETAILS.md)
- [API_DOCS.md](./API_DOCS.md)
- [VIVA_PREP.md](./VIVA_PREP.md)
- [MASTER_CONTEXT.md](./MASTER_CONTEXT.md)
- [STUDENT_PROJECT_GUIDE.md](./STUDENT_PROJECT_GUIDE.md) — complete end-to-end student & reviewer handbook
