# Civic Voice — Civic Complaint Intelligence System

An end-to-end NLP + Machine Learning grievance intelligence platform built with **FastAPI**, **Scikit-learn**, **SpaCy**, **NLTK**, **SQLite**, **React**, **TypeScript**, and **Three.js**.

- **Live Frontend:** https://civic-voice-eta.vercel.app
- **Coverage:** 97 Indian Central Ministries & Departments
- **Core Pipeline:** NLP preprocessing (`_get_nlp()` lazy-cached SpaCy + NLTK) → Combined Feature Engineering + RFE (500 features) → Department (`RandomForestClassifier`), Urgency (`RandomForestClassifier` + emergency keyword overrides), Resolution (`LogisticRegression`) → Context-Aware Policy Summarizer (`AMRUT 2.0` / `Jal Jeevan Mission` + TF-IDF top-3 extraction)

## Local Quick Start

1. **Backend (`http://127.0.0.1:8000`):**
   ```bash
   pip install -r requirements.txt
   python -m spacy download en_core_web_sm
   python -m uvicorn api.main:app --host 127.0.0.1 --port 8000
   ```

2. **Frontend (`http://localhost:5173`):**
   ```bash
   npm install
   npm run dev
   ```

3. **Optional Tunnel for Remote Vercel Frontend (`VITE_API_URL`):**
   ```powershell
   cloudflared tunnel --protocol http2 --url http://127.0.0.1:8000
   ```

See [docs/PHASE_TRACKER.md](docs/PHASE_TRACKER.md) and [docs/SETUP.md](docs/SETUP.md) for full documentation.
