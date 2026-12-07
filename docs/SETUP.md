# Setup & Deployment Instructions

## Prerequisites
- **Python 3.11+** (tested on Python `3.11.9`)
- **Node.js 18+** & **npm**
- **Git**

---

## 1. Clone Repository
```bash
git clone https://github.com/Shashank531/CIVIC-VOICE.git
cd CIVIC-VOICE
```

## 2. Backend Setup (Python)
```bash
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # Mac/Linux

pip install -r requirements.txt
python -m spacy download en_core_web_sm
python -m nltk.downloader punkt stopwords wordnet averaged_perceptron_tagger punkt_tab
```

## 3. Frontend Setup (Root `src/`)
```bash
npm install
```

---

## 4. Run Locally (Development)
1. **Start FastAPI Backend** (from repo root):
   ```bash
   python -m uvicorn api.main:app --host 127.0.0.1 --port 8000
   ```
2. **Start Vite Frontend** (in a second terminal at repo root):
   ```bash
   npm run dev
   # Frontend: http://localhost:5173 (connects to http://localhost:8000 by default)
   ```

---

## 5. Optional: Retrain Models & Run End-to-End Tests
- **Full model training (`train_models.py`):**
  ```bash
  python models/train_models.py
  ```
- **End-to-end API pipeline test (`tests/test_pipeline.py`, requires backend running on `127.0.0.1:8000`):**
  ```bash
  python tests/test_pipeline.py
  ```

---

## 6. Production Deployment (Vercel + Cloudflare Tunnel)
Because the `97`-class Random Forest + SpaCy + NLTK runtime footprint (~`462 MB` RSS) sits near `512 MB` free PaaS container caps:
- **Frontend (`Vercel`):**
  - `vercel.json` builds the Vite static bundle (`@vercel/static-build` → `dist/`) and `.vercelignore` excludes backend Python folders (`/api/`, `/models/`, `/data/`, `/requirements.txt`).
  - Set Vercel Environment Variable `VITE_API_URL` to your backend HTTPS URL (live app: `https://civic-voice-eta.vercel.app`).
- **Backend (`Cloudflare Tunnel` on local machine):**
  ```powershell
  cloudflared tunnel --protocol http2 --url http://127.0.0.1:8000
  ```
  Copy the generated `https://*.trycloudflare.com` URL into Vercel `VITE_API_URL` and redeploy.
