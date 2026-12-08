# Hosting and Live URL Decision Record

**Documented:** 2026-12-08
**Project:** Civic Voice (`Shashank531/CIVIC-VOICE`)

This document records the hosting options we tested or evaluated, why the previous public-link approaches were unreliable, and the current decision. It is a history and decision record, not a promise that an old public URL still works.

## Current Status

- There is **no maintained public live URL** for the complete application.
- The Vercel Git connection was disconnected. An old Vercel deployment or status may still appear in Vercel history, but it is not the supported deployment.
- The supported setup is self-hosting with Docker Compose. It serves the frontend and FastAPI together and persists SQLite data in a Docker volume.
- `http://localhost:8080` is reachable from the host computer. Other devices on the same local network can use the host's LAN IP and port `8080`. Neither URL is automatically public on the internet.
- The Compose configuration was committed, but its full container startup was not verified in the earlier coding environment because Docker was unavailable there. See [SETUP.md](./SETUP.md) for current launch steps.

## Approaches Tried or Evaluated

### 1. Vercel frontend with the API on a personal computer — tested, then abandoned

The React/Vite frontend was deployed to Vercel, but the FastAPI backend, trained models, and SQLite database were not part of that static frontend deployment. The public page could load while API-dependent features such as Citizen Code login, complaint analysis, and saved history failed whenever the backend was unreachable.

The frontend's `VITE_API_URL` initially pointed at an old temporary tunnel address. Restarting Vite and FastAPI locally restored local access, but did not solve the public API connection: `localhost` in a visitor's browser refers to that visitor's own device, not the developer's computer.

**Outcome:** Vercel could serve the frontend, but it was not a complete or independent hosting solution for this app. A remote API host was still required.

### 2. Cloudflare Quick Tunnel — attempted for temporary access

Quick Tunnel attempts were made to expose the local API. They failed from the network during the first attempts and, regardless, Quick Tunnels are temporary URLs intended for testing rather than a durable application endpoint.

**Outcome:** Not used as a production route. A temporary tunnel still depends on the origin computer, API process, and tunnel process staying online.

### 3. `localhost.run` SSH reverse tunnel — worked briefly, then became unreliable

An SSH reverse tunnel was used as another way to expose the local FastAPI service without provisioning a server. The API health check and a Vercel-origin CORS preflight succeeded through the tunnel. The tunnel provider later rotated the assigned hostname; the earlier address returned `502`, and the free tunnel was also subject to availability/throttling.

Vercel's `VITE_API_URL` was changed to a current tunnel address and a redeploy was initiated. Even if that deployment served successfully, the setup still required the user's computer, backend, and tunnel to remain online, and the URL could change again.

**Outcome:** Useful as a short diagnostic, not reliable for a permanent live link. The Vercel connection was later disconnected.

### 4. Render Free — evaluated/tried, rejected for this workload

The Render free service limit encountered during the attempt was about **512 MiB of memory**. Measurements for this project were too close to or above that limit: roughly **462 MiB** during ordinary runtime and around **545–551 MiB** during model-loading experiments. The department model was about **12.5 MB compressed on disk** but expanded to about **209 MB** in memory.

Compressing model files did not solve the runtime-memory problem: the model still had to be loaded and expanded for inference. Render Free also sleeps when idle and its local filesystem is not durable, so SQLite complaint data would need separate persistent storage.

**Outcome:** Not selected. File compression alone could not make the application fit the observed memory peak or provide persistent SQLite storage.

### 5. Oracle Cloud Always Free VM — evaluated, blocked before provisioning

An always-on VM appeared to offer more memory and control than the small free application tiers. Account creation requested a credit card, which was not available. No Oracle VM was provisioned and no application was deployed there.

A Caddy/reverse-proxy setup and the possibility of running a named Cloudflare Tunnel on such a VM were discussed as possible designs, but they were not deployed.

**Outcome:** Not available to this project at the time because verification prevented VM creation.

### 6. Named Cloudflare Tunnel — discussed, not deployed

A named Cloudflare Tunnel can provide a stable hostname when configured with a domain and an always-on origin server. It is a connection mechanism, not a host for the FastAPI backend: the VM or computer running the API must still stay online. A tunnel attached to a sleeping/offline origin cannot serve the application.

**Outcome:** Not implemented. Without a provisioned always-on host and a suitable domain/Cloudflare setup, it would not have solved the original availability problem.

### 7. Docker Compose self-hosting — selected

The repository now includes a Compose setup that builds the frontend and FastAPI service, routes `/api` through Nginx, and stores SQLite data in the persistent `civic_voice_data` volume. The documented launch command is:

```bash
docker compose up --build -d
```

The host opens `http://localhost:8080`. A phone or another computer on the same Wi-Fi can open `http://<host-LAN-IP>:8080`; see [README.md](../README.md) or [SETUP.md](./SETUP.md). The host must remain powered on with Docker running. This setup does not publish a public URL by itself.

**Outcome:** Current supported deployment configuration for running the complete app locally or on a machine the user controls. Full Compose runtime verification was still pending in the earlier coding environment.

### 8. Local Vite + FastAPI development — retained for development, not public hosting

The developer workflow runs FastAPI on port `8000` and Vite on port `5173`. Vite forwards `/api` to the local API. This is useful for coding and can be previewed from a phone on the same Wi-Fi when Vite is started with `--host 0.0.0.0`; it is not a permanent public deployment.

## Decision

For now, use Docker Compose on a computer or server that remains online. If a stable public URL is required later, the project needs an always-on host with enough memory, persistent database storage, a stable public hostname, and a secure HTTPS/reverse-proxy setup. The attempts above did not produce such a public deployment.

Hosting status and method details are also summarized in the [project README](../README.md), [setup guide](./SETUP.md), and [Viva preparation notes](./VIVA_PREP.md).
