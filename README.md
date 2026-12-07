---
title: Civic Voice API
emoji: 🏛️
colorFrom: red
colorTo: gray
sdk: docker
app_port: 7860
---

# Civic Voice — Civic Complaint Intelligence System

FastAPI + scikit-learn + SpaCy + NLTK backend for classifying Indian civic complaints across 97 ministries/departments, urgency levels, resolution timelines, named entities, and context-aware policy summaries.

## Local Development

- **Backend:** `uvicorn api.main:app --host 127.0.0.1 --port 8000`
- **Frontend:** `npm run dev` (set `VITE_API_URL` to override `http://localhost:8000`)
