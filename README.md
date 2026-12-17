# One-Stop Monitoring and Observability Platform

A unified, containerized **Monitoring & Observability Platform** built on **Ubuntu Linux** using **Prometheus**, **Grafana**, **Node Exporter**, **cAdvisor**, and **Docker Compose**—paired with a real **3-tier MERN Stack** web application (**MongoDB, Express.js, React, Node.js**) to demonstrate live host metrics, container performance tracking, traffic spike analysis, and outage recovery.

![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![Prometheus](https://img.shields.io/badge/Prometheus-Monitoring-E6522C?logo=prometheus&logoColor=white)
![Grafana](https://img.shields.io/badge/Grafana-Dashboards-F46800?logo=grafana&logoColor=white)
![MERN](https://img.shields.io/badge/Stack-MERN-3FA037?logo=mongodb&logoColor=white)
![Ubuntu](https://img.shields.io/badge/OS-Ubuntu%2026.04%20LTS-E95420?logo=ubuntu&logoColor=white)

---

## Key Highlights

- **Unified Host + Container Observability:** Monitors Ubuntu/Linux VM system metrics (`Node Exporter`) alongside per-container resource metrics (`cAdvisor`) in one centralized stack.
- **Full 3-Tier MERN Application Deployment:** Containerized React + Nginx frontend (`multi-stage Dockerfile`), Node.js + Express REST API, and persistent MongoDB 7 database.
- **Real-Time Traffic & Failure Testing:** Demonstrated live CPU, memory, and network spikes under load, plus container outage detection (`docker stop`) and recovery (`docker start`).
- **Dashboards-as-Code:** Includes an exportable custom Grafana dashboard ([mern-docker-dashboard.json](grafana/mern-docker-dashboard.json)) alongside community Node Exporter Full (`ID: 1860`).

---

## System Architecture

```mermaid
flowchart LR
    Browser["Browser / User"] -->|":8080"| FE["mern-frontend (React + Nginx)"]
    FE -->|"/tasks, /health, /compute"| BE["mern-backend (Node + Express :5000)"]
    BE -->|"mongoose :27017"| DB["mern-mongo (MongoDB 7)"]

    Host["Ubuntu Linux Host (/proc, /sys)"] -->|"Reads OS Metrics"| NE["node-exporter (:9100)"]
    Docker["Docker Engine & cgroups"] -->|"Reads Container Metrics"| CA["cadvisor (:8081 -> :8080)"]

    NE -->|"/metrics"| Prom["Prometheus (:9090, scrapes every 5s)"]
    CA -->|"/metrics"| Prom
    BE -->|"/metrics"| Prom

    Prom -->|"PromQL Queries"| Graf["Grafana (:3000)"]
```

### How It Works
1. **Node Exporter** collects host-level OS metrics (CPU load, RAM, swap, disk I/O, network interfaces) by mounting `/proc`, `/sys`, and `/` in read-only mode.
2. **cAdvisor** inspects Docker cgroups and container metadata to expose per-container CPU %, memory usage, and network RX/TX rates.
3. **Prometheus** scrapes `node-exporter`, `cadvisor`, `mern-backend`, and itself every **5 seconds**, storing time-series metrics in `prometheus_data`.
4. **Grafana** queries Prometheus over Docker's private `monitoring` bridge network (`http://prometheus:9090`) and visualizes everything in live dashboards.

---

## Services & Ports

| Service | Container Name | Image / Build | Host Port | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend** | `mern-frontend` | `./mern-app/frontend` (`node:20-alpine` -> `nginx:alpine`) | `8080` | React Task Portal UI & Nginx reverse proxy |
| **Backend** | `mern-backend` | `./mern-app/backend` (`node:20-alpine`) | `5000` | Express REST API (`/tasks`, `/health`, `/compute`, `/metrics`) |
| **Database** | `mern-mongo` | `mongo:7` | *(internal `27017`)* | Persistent MongoDB storage (`mongo_data` volume) |
| **Node Exporter** | `node-exporter` | `prom/node-exporter:latest` | `9100` | Ubuntu host CPU, RAM, disk, and network metrics |
| **cAdvisor** | `cadvisor` | `ghcr.io/google/cadvisor:latest` | `8081` | Per-container CPU, memory, and network telemetry |
| **Prometheus** | `prometheus` | `prom/prometheus:latest` | `9090` | Time-series database & metric scraper |
| **Grafana** | `grafana` | `grafana/grafana:latest` | `3000` | Interactive monitoring dashboards (`admin` / `admin`) |

---

## Project Structure

```text
Monitoring-Project/
├── docker-compose.yml                  # Orchestrates all 7 containers, volumes & network
├── prometheus/
│   └── prometheus.yml                  # Scrape targets and 5s global interval
├── grafana/
│   └── mern-docker-dashboard.json      # Custom MERN & Docker observability dashboard
├── mern-app/
│   ├── backend/
│   │   ├── Dockerfile                  # Node.js 20 Alpine backend image
│   │   ├── package.json                # Express, Mongoose, CORS dependencies
│   │   └── server.js                   # REST API + /health, /compute, /metrics routes
│   └── frontend/
│       ├── Dockerfile                  # Multi-stage build (Vite React -> Nginx)
│       ├── nginx.conf                  # Serves React & proxies /tasks, /health, /compute
│       ├── package.json
│       ├── vite.config.js
│       ├── index.html
│       └── src/
│           ├── main.jsx
│           └── App.jsx                 # MERN Task & Health Portal UI
└── Screenshots/                        # Project verification & demo screenshots
```

---

## Quick Start

### Prerequisites
- **Ubuntu Linux** (native VM or WSL2 with `systemd`)
- **Docker Engine** & **Docker Compose** (`docker compose version`)

### 1. Clone and Start the Platform
```bash
git clone https://github.com/Poojana-S/Monitoring-Project.git
cd Monitoring-Project
docker compose up -d --build
```

### 2. Verify All 7 Containers Are Running
```bash
docker compose ps
```

### 3. Access the Services in Your Browser
| Interface | URL | Notes |
| :--- | :--- | :--- |
| **MERN Web Application** | http://localhost:8080 | Add/delete tasks in MongoDB & view live status |
| **Backend Health Endpoint** | http://localhost:5000/health | JSON health & database connectivity check |
| **Prometheus UI & Targets** | http://localhost:9090/targets | Inspect scrape health & run PromQL queries |
| **cAdvisor UI** | http://localhost:8081 | Raw container inspection UI |
| **Grafana Dashboards** | http://localhost:3000 | Login: `admin` / `admin` |

### 4. Configure Grafana Dashboards
1. In Grafana, go to **Connections -> Data sources -> Add data source -> Prometheus**.
2. Set **Prometheus server URL** to `http://prometheus:9090` and click **Save & test**.
3. **Import Ubuntu Host Dashboard:** Go to **Dashboards -> New -> Import**, enter ID **`1860`** (*Node Exporter Full*), select `prometheus`, and click **Import**.
4. **Import MERN Container Dashboard:** Go to **Dashboards -> New -> Import -> Upload dashboard JSON file**, upload `grafana/mern-docker-dashboard.json`, select `prometheus`, and click **Import**.

---

## MERN Backend API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/tasks` | Fetch all tasks stored in MongoDB |
| `POST` | `/tasks` | Create a new task (`{ "title": "..." }`) |
| `DELETE` | `/tasks/:id` | Delete a task by MongoDB ID |
| `GET` | `/health` | Returns `200 healthy` when MongoDB is connected, or `503 degraded` |
| `GET` | `/compute` | Executes a CPU-intensive loop for load-testing demonstrations |
| `GET` | `/metrics` | Exposes Prometheus metrics (`mern_http_requests_total`, `mern_mongodb_connected`) |

---

## Visual Walkthrough & Live Demonstrations

### 1. All 7 Containers Built & Running
`docker compose up -d --build` builds the custom MERN images, creates the `monitoring` bridge network and persistent volumes, and starts all 7 containers.

![All 7 Containers Running](Screenshots/7%20Containers.png)

### 2. Backend & MongoDB Health Verification
Calling `/health` confirms Express is running inside its Docker container and connected to MongoDB.

![Backend Health Endpoint](Screenshots/health.png)

### 3. Prometheus Scrape Targets & PromQL Verification
All configured targets report **`UP`** in Prometheus, and PromQL queries (`container_memory_usage_bytes{name=~"mern-.*"}`) return live series for `mern-backend`, `mern-mongo`, and `mern-frontend`.

![Prometheus Target Health](Screenshots/Target%20Health.png)

![PromQL Query Execution](Screenshots/query%20execute.png)

### 4. Ubuntu System & MERN Container Dashboards
**Node Exporter Full** tracks Ubuntu host CPU (`1.7%`), system load (`1.1%`), RAM (`18.0%` of `8 GiB`), and RootFS usage across 12 CPU cores, while the custom **MERN Stack & Docker Container Observability** dashboard monitors all 3 application containers at baseline.

![Node Exporter Dashboard](Screenshots/Node%20Exporter%20dashboard.png)

![MERN Container Dashboard Baseline](Screenshots/Mern%20dashboard.png)

---

### 5. Experiment 1 — Increased Traffic Load Simulation
To simulate a sudden surge of user traffic through Nginx (`:8080`) to Express and MongoDB:
```bash
for i in $(seq 1 400); do curl -s http://localhost:8080/compute > /dev/null; curl -s http://localhost:8080/tasks > /dev/null; done
```

**Observed Impact in Grafana:**
- **`mern-backend` CPU:** Spiked from `0.232%` to **`26.0%`**
- **`mern-backend` Memory:** Doubled from `25.3 MiB` to **`57.1 MiB`**
- **`mern-frontend` CPU:** Rose from `0%` to **`0.586%`** (reverse-proxying 800 requests)
- **`mern-mongo` CPU:** Increased from `0.904%` to **`1.47%`**
- **Container Network Traffic (RX/TX):** Surged to **`~20 kB/s`**, then returned smoothly to baseline after load finished.

![Load Spike in Grafana](Screenshots/After%20command%20in%20terminal%201.png)

![Post-Load Stabilization](Screenshots/After%20command%20in%20terminal%202.png)

---

### 6. Experiment 2 — Container Outage & Recovery Simulation
To test failure visibility, `mern-backend` was stopped while keeping the frontend, database, and monitoring stack running:
```bash
docker stop mern-backend
```

**Observed Behavior:**
- **MERN UI (`:8080`):** React frontend remained accessible via Nginx and immediately displayed `Backend: offline` and `MongoDB: unreachable`.
- **Grafana Dashboard:** Once cAdvisor evicted the stopped container, **Active MERN Containers** dropped from `3` (Green) -> **`2` (Yellow)**, **Total Running Docker Containers** dropped from `7` (Green) -> **`6` (Red)**, and the `mern-backend` metric line stopped at `17:58:30`.

![Container Outage Detected in Grafana](Screenshots/After%20backend%20stop%20containers%20in%20dashboard.png)

**Recovery:**
```bash
docker start mern-backend
```
Grafana restored **`3` / `7` (Green)** and clearly recorded the exact outage window (`17:58:30` to `18:01:25`) followed by recovery at `18:01:30`.

![Container Recovery in Grafana](Screenshots/After%20start%20backend%20container.png)

---

## Key Engineering Lessons Learned

- **Docker Service Discovery:** Containers resolve one another over the `monitoring` bridge network using service names (`mongo:27017`, `backend:5000`, `prometheus:9090`) rather than hardcoded IPs or `localhost`.
- **Multi-Stage Docker Builds:** Compiling the React app with `node:20-alpine` and copying only `/app/dist` into `nginx:alpine` drastically reduces image size and attack surface.
- **cAdvisor Caching vs. Direct App Probing:** `docker stop` retains container metadata on `/var/lib/docker`, so cAdvisor briefly caches stopped containers before eviction—highlighting why pairing infrastructure metrics (`cAdvisor` + `Node Exporter`) with direct application `/metrics` probing yields faster outage detection.

---

## Daily Management Commands

```bash
# Pause all containers without losing data
docker compose stop

# Resume all containers in the background
docker compose up -d

# View live logs for a specific service
docker compose logs -f backend

# Stop and remove containers (preserves named volumes)
docker compose down
```
