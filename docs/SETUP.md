# Self-Hosting and Local Development

There is no maintained public live URL for the full app. See [HOSTING_HISTORY.md](./HOSTING_HISTORY.md) for the Vercel/tunnel, Render Free, Oracle Cloud, and Cloudflare approaches and their outcomes.

## Requirements

For the self-hosted Docker setup:
- Docker Desktop on Windows/macOS, or Docker Engine with the Compose plugin on Linux.
- Enough memory to run the Python API, NLP libraries, and models (the measured runtime is approximately 462 MB before container overhead).

For local development:
- Python 3.11+
- Node.js 20.19+ (or 22.12+) and npm
- Git

## Self-Host with Docker Compose

Clone the repository and enter its folder:

```bash
git clone https://github.com/Shashank531/CIVIC-VOICE.git
cd CIVIC-VOICE
```

Build and start the frontend and API:

```bash
docker compose up --build -d
```

Open `http://localhost:8080`. The frontend and API share one origin, and the API is only reachable through the frontend's `/api` route. The SQLite database is stored in the persistent `civic_voice_data` Docker volume.

Useful commands:

```bash
docker compose logs -f
docker compose down
```

`docker compose down` stops and removes the containers but preserves the database volume. Do not use `docker compose down -v` unless you intend to delete the stored database.

The service is available only while the host computer and Docker are running. Devices on the same local network can visit `http://<host-LAN-IP>:8080`. This setup does not make the app available on the public internet; avoid router port-forwarding without adding appropriate TLS, authentication, and security controls.

### Open on a Phone or Tablet

Docker Compose runs on the host computer or server, not directly on the phone. Keep the host running and connect the phone to the same Wi-Fi network. Find the host's local IPv4 address (`ipconfig` on Windows, `ipconfig getifaddr en0` on macOS, or `hostname -I` on Linux), then open `http://<host-LAN-IP>:8080` in the phone's browser. For example, if the host address is `192.168.1.25`, open `http://192.168.1.25:8080`.

`localhost` on a phone points to the phone, not the host. If access fails, check the Wi-Fi connection and the host firewall's private-network access for port `8080`. This does not publish the app to the public internet.

## Local Development

The backend entry point is `api/main.py` inside the cloned repository. Run both the backend and frontend commands from the repository root (`CIVIC-VOICE`), not from inside `api/`. The backend loads its models and data from sibling folders in that root.

The local development layout is:

```text
CIVIC-VOICE\
├── api\main.py        # FastAPI backend
├── models\            # Trained model files loaded by the backend
├── data\              # Dataset and local SQLite database
├── src\               # React frontend
└── package.json
```

In PowerShell, clone the repository and move into its root:

```powershell
git clone https://github.com/Shashank531/CIVIC-VOICE.git
cd CIVIC-VOICE
```

Install Python dependencies and language data:

```powershell
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python -m spacy download en_core_web_sm
python -m nltk.downloader punkt stopwords wordnet averaged_perceptron_tagger punkt_tab
```

Install the frontend dependencies from the same repository root:

```powershell
npm install
```

Start the backend in the first terminal. The command runs `api.main:app` from the repository root and serves the API on port `8000`:

```powershell
python -m uvicorn api.main:app --host 127.0.0.1 --port 8000
```

Leave that terminal running. Open a second terminal, change to the same repository root, and start the frontend:

```powershell
cd CIVIC-VOICE
npm run dev
```

Open `http://localhost:5173` on the host. Vite proxies frontend `/api` requests to the FastAPI backend at `http://127.0.0.1:8000`. To check the backend directly, open `http://127.0.0.1:8000/health`; interactive API documentation is at `http://127.0.0.1:8000/docs`.

### Stop Local Development

Press `Ctrl+C` in each terminal running the frontend and backend. This stops both local development servers; your project files and data remain in place.

For a mobile development preview, stop Vite and restart it with `npm run dev -- --host 0.0.0.0`. Then open `http://<host-LAN-IP>:5173` on a phone connected to the same Wi-Fi. This exposes the development server to the local network while it is running.

## Optional: Retraining and API Tests

Run the model training pipeline:

```powershell
python models/train_models.py
```

With FastAPI running locally, execute the end-to-end API test:

```powershell
python tests/test_pipeline.py
```
