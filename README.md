# Efficient Algorithm-Based Smart Food Redistribution Network to Reduce Food Waste

An Eco-Tech full-stack web application and algorithmic optimization engine designed to minimize perishable urban food waste by matching surplus food from donors (hotels, supermarkets, restaurants, bakeries) to NGOs, shelters, and community kitchens using urgency scoring, shortest-path routing, and bipartite optimization.

---

## Folder Structure

```text
Smart-Food-Redistribution-Network/
├── backend/
│   ├── algorithms/
│   │   ├── urgency_scorer.py      # Non-linear spoilage decay scoring (0–100)
│   │   ├── matching_engine.py     # Bipartite Kuhn-Munkres (Hungarian) matcher
│   │   ├── route_optimizer.py     # Nearest-Neighbor + 2-Opt route refinement
│   │   ├── fcfs_matcher.py        # Naive First-Come-First-Served baseline
│   │   └── metrics.py             # Food rescued, meals, CO2e, comparative stats
│   ├── tests/
│   │   ├── test_algorithms.py     # Unit tests for constraints & optimization gains
│   │   └── test_api.py            # FastAPI integration tests
│   ├── database.py                # SQLite schema & persistence helpers
│   ├── seed_data.py               # Pre-seeded donors, recipients, volunteers, batches
│   ├── main.py                    # FastAPI REST endpoints
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── algorithms/
    │   │   └── redistributionEngine.ts  # Real-time TypeScript Greedy, Dijkstra & Weighted Bipartite engines
    │   ├── components/
    │   │   ├── CommandShell.tsx         # Eco-Tech sidebar, top command bar & light/dark toggle
    │   │   ├── QuickDashboardView.tsx   # Executive overview dashboard & priority dispatches
    │   │   ├── LiveNetworkView.tsx      # Interactive SVG city map, animated routes & node drawer
    │   │   ├── AnalyticsDashboardView.tsx # KPI cards, Recharts charts & algorithm benchmark table
    │   │   ├── DonorQuickPostView.tsx   # 3-step surplus posting form with instant match toast
    │   │   └── NgoRecipientFeedView.tsx # Filterable NGO incoming feed & receipt confirmation
    │   ├── data/
    │   │   └── seedNetwork.ts           # 15 urban nodes, road graph & surplus seed dataset
    │   ├── types/
    │   │   └── network.ts               # Strict TypeScript interfaces
    │   ├── App.tsx
    │   └── main.tsx
    ├── package.json
    └── tsconfig.json
```

---

## Core Algorithms Implemented

1. **Perishability-First Greedy Matching (`O(N log N)`):** Prioritizes batches strictly by shortest remaining shelf life to rescue expiring food first.
2. **Dijkstra's Shortest Path Routing (`O((V + E) log V)`):** Computes minimum-distance paths across the weighted urban arterial road graph connecting couriers, donors, and NGO hubs.
3. **Weighted Multi-Objective Optimization (`O(N³)` Bipartite):** Solves global maximum-weight assignment via Kuhn-Munkres (Hungarian) optimization balancing spoilage urgency (`45%`), shortest-path travel distance (`30%`), capacity fit (`15%`), and shelter priority (`10%`), while enforcing dietary and cold-chain constraints.
4. **2-Opt Local Search Route Refinement (Backend VRP):** Improves multi-stop courier sequences while preserving pickup-before-dropoff precedence and vehicle payload limits.

---

## Quick Start

### 1. Frontend (React + TypeScript + Vite + Tailwind + Framer Motion + Recharts)
```bash
cd frontend
npm install
npm run dev
```
Open `http://127.0.0.1:5173/` in your browser.

### 2. Backend (FastAPI + SQLite + Unit Tests)
```bash
pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```
API docs are available at `http://127.0.0.1:8000/docs`.

Run the backend test suite:
```bash
python -m unittest discover backend/tests -v
```
