# CloudPulse FinOps — Multi-Cloud Cost Optimization Dashboard

A full-stack **Multi-Cloud FinOps & Cost Optimization Platform** built for unifying, analyzing, and optimizing cloud infrastructure spending across **AWS**, **Microsoft Azure**, and **Google Cloud Platform (GCP)**.

---

## Core Capabilities

1. **FOCUS-Aligned Multi-Cloud Cost Normalization**
   - Normalizes heterogeneous billing feeds (`Amazon EC2`, `Azure Virtual Machines`, `Compute Engine`, `RDS`, `Azure SQL`, `Vertex AI`, `NAT Gateway`, etc.) into canonical FinOps categories (`Compute`, `Storage`, `Database`, `Networking`, `Kubernetes`, `AI & Analytics`).
2. **Automated Cost Optimization Engine**
   - **Rightsizing**: Identifies over-provisioned compute/database tiers (`P95 CPU <= 28%`, `P95 Mem <= 42%`) and recommends right-sized SKUs with projected monthly & annual savings.
   - **Idle & Zombie Resource Detection**: Flags unattached EBS/Managed Disks, idle Load Balancers, and zero-traffic NAT Gateways.
   - **Storage Lifecycle Tiering**: Recommends `gp2 -> gp3`, `S3 Intelligent-Tiering`, `Azure Blob Cool/Archive`, and `GCS Autoclass`.
   - **Non-Prod Auto-Scheduling**: Flags 24/7 `dev` and `staging` workloads for off-hours shutdown (~58% savings).
   - **Realized vs. Identified Savings Tracking**: One-click **Apply / Dismiss / Reopen** persisted in SQLite updates the live FinOps Health Score and KPIs.
3. **Statistical Cost Anomaly Detection**
   - Computes a rolling **14-day Z-score** per `(provider, category)` and triggers `warning` / `critical` alerts when daily spend exceeds `z >= 2.25` and `+$140` above baseline, with Acknowledge/Resolve triage.
4. **Commitment & Pricing What-If Simulator**
   - Interactive modeler for **AWS Savings Plans**, **Azure Reservations**, and **GCP Committed Use Discounts (CUDs)** across 1-year and 3-year terms, `No Upfront` / `Partial Upfront` / `All Upfront` options, and `10%–95%` coverage sliders, calculating break-even months and annual net ROI.
5. **Budget Guardrails & CSV Billing Ingestion**
   - Create and monitor monthly multi-cloud/team budgets with warning thresholds.
   - Upload or paste custom CSV billing records to ingest into SQLite and trigger live anomaly re-scoring, plus export optimization reports as CSV or JSON.
6. **User Authentication & Session Persistence**
   - Sign in or register accounts with `scrypt` salted password hashing (`node:crypto`) and `HttpOnly` session cookies stored in SQLite (`users` and `sessions` tables).
   - Demo login available on the sign-in screen (`prakash@cloudpulse.io` / `admin123`).

---

## Architecture

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide Icons (`src/`)
- **Backend API**: Node.js, Express, `node:sqlite` (`DatabaseSync` with WAL persistence in `data/finops.db`) (`server/`)
- **Optimization & Anomaly Core**: Pure TypeScript FinOps algorithms (`server/finopsEngine.ts`) with unit tests (`server/tests/finopsEngine.test.ts`)

### API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Service health check (public) |
| `POST` / `GET` | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me` | User registration, login, logout, and session check |
| `GET` | `/api/dashboard` | KPIs, daily multi-cloud series, provider/category breakdowns, top anomalies & recommendations |
| `GET` | `/api/resources` | Searchable & filterable multi-cloud resource inventory |
| `GET` / `PATCH` | `/api/recommendations`, `/api/recommendations/:id` | List recommendations and persist `pending` / `applied` / `dismissed` state |
| `POST` | `/api/recommendations/analyze` | Re-run optimization engine across resource telemetry |
| `POST` | `/api/simulator/commitments` | Simulate 1-yr / 3-yr Savings Plans, RIs, and CUDs |
| `GET` / `PATCH` | `/api/anomalies`, `/api/anomalies/:id` | List and triage Z-score cost anomalies |
| `GET` / `POST` / `DELETE` | `/api/budgets`, `/api/budgets/:id` | Manage monthly budget guardrails |
| `GET` / `POST` | `/api/accounts`, `/api/accounts/:id/sync` | Manage and sync cloud account connectors |
| `POST` | `/api/ingest/csv` | Ingest custom CSV billing records & re-run anomaly detector |
| `GET` | `/api/export/report` | Export recommendations & anomalies (`?format=csv` or `json`) |

---

## Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Run unit & integration tests
npm test

# 3. Start both API server (port 4000) and Vite frontend (port 5173)
npm run dev
```

For production mode:

```bash
npm run build
npm start
# App & API served on http://localhost:4000
```

---

## Deployment

Deployment configurations are included in the repository:
- **Render (Free Docker Web Service via `render.yaml`)**: Push the repo to GitHub, open [Render](https://render.com), choose **New -> Blueprint**, and connect your repository. `render.yaml` + `Dockerfile` automatically run on **Node 24** with `/api/health` checks.
- **Docker (Any Cloud VM / Railway / Fly.io / AWS EC2)**:
  ```bash
  docker build -t cloudpulse-finops .
  docker run -p 4000:4000 -v finops_data:/app/data cloudpulse-finops
  ```
- **Environment Variables**: `PORT` (default `4000`), `DB_PATH` (default `./data/finops.db`), `SMTP_USER` (Gmail address), `SMTP_PASS` (16-character Gmail App Password for Forgot Password emails), `SMTP_FROM` (optional sender display name). See `.env.example`.
