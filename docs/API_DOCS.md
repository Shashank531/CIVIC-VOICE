# API Documentation

## Base URLs
- **Direct local API:** `http://127.0.0.1:8000`
- **Self-hosted app:** `http://localhost:8080` (API routes are under `/api`)
- **Interactive Docs:** `http://127.0.0.1:8000/docs` locally or `http://localhost:8080/api/docs` when self-hosted; ReDoc is available at the corresponding `/redoc` path.

There is no maintained public API base URL. The self-hosted Compose setup exposes the API through the frontend's same-origin `/api` route; do not configure a stale Vercel or temporary-tunnel URL. See [HOSTING_HISTORY.md](./HOSTING_HISTORY.md) for previous deployment attempts and status.

---

## Health & Discovery

### `GET /health`
Returns backend status, supported department count (`97`), and loaded classifier names (`LogisticRegression` for department routing, `RandomForestClassifier` for urgency, and `LogisticRegression` for resolution).

### `GET /departments`
Returns sorted list of all **97** central ministries and departments (`{"departments": [...]}`).

---

## Citizen Code Auth & Profile

### `POST /auth/login`
- Create new code: `{"mode": "new", "name": "Shashank", "city": "Pune"}` → returns `{"user": {...}, "is_new": true}` with generated `user_code` (e.g., `SHASH48`).
- Sign in with existing code: `{"mode": "code", "user_code": "SHASH48"}` → returns `{"user": {...}, "is_new": false}` (`404` if not found).

### `GET /auth/me/{user_code}`
Fetch citizen profile and complaint count without mutating `last_login_at`.

### `PUT /auth/profile/{user_code}`
Update `display_name` and `city` (`{"display_name": "...", "city": "..."}`) and sync `data/users.csv`.

---

## Complaint Analysis

### `POST /analyze`
Requires signed-in `user_code` and `complaint_text` (min length `10`).

**Request Body:**
```json
{
  "complaint_text": "For the past 15 days residents of Kalyan Maharashtra have been facing irregular water supply. Municipal authorities are not responding.",
  "user_code": "SHASH48"
}
```

**Response (`AnalyzeResponse`):**
```json
{
  "department": "Ministry of Jal Shakti",
  "department_confidence": 0.70,
  "urgency_level": "High",
  "urgency_score": 0.65,
  "urgency_override": false,
  "resolution_prediction": "Medium",
  "resolution_days_expected": "Expected in 8-30 days",
  "policy_summary": "The Ministry of Jal Shakti oversees urban water supply through the AMRUT 2.0 mission...",
  "extracted_entities": {
    "location": "Kalyan, Maharashtra",
    "dates_mentioned": ["the past 15 days"],
    "numeric_mentions": []
  },
  "features_used": "TF-IDF (1-2 ngrams) for department; combined features for urgency and resolution",
  "complaint_ref": "CV-2026-0267",
  "created_at": "2026-12-07T19:40:00Z",
  "saved": true
}
```

**Status Codes:** `200` Success · `400` Text `< 10` chars · `401` Invalid/missing `user_code` · `500` Internal error.

---

## User Complaints, Feedback, Delete & CSV Export

- **`GET /complaints/user/{user_code}`** — Lists citizen's complaints (newest first), attached feedback, urgency counts, and top departments summary.
- **`GET /complaints/detail/{complaint_ref}?user_code=...`** — Single complaint record (enforces `user_code` ownership, `403` otherwise).
- **`POST /complaints/{complaint_ref}/feedback`** — Submit routing accuracy (`is_accurate`), `1–5` `rating`, optional `corrected_department`, and `comment`; syncs `data/feedback.csv`.
- **`DELETE /complaints/{complaint_ref}?user_code=...`** — Deletes user's complaint (enforces `user_code` ownership) and syncs CSVs.
- **`GET /export/complaints.csv?user_code=...`** — Downloads a per-user CSV filtered strictly to `user_code`.

---

## Running the Backend
```bash
python -m uvicorn api.main:app --host 127.0.0.1 --port 8000
```
*(Or `python api/main.py` — reads `PORT` environment variable with fallback to `8000`.)*
