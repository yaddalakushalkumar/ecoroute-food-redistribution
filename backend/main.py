"""
FastAPI Server for Smart Food Redistribution Network
Exposes REST endpoints for the full-stack web application.
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
import os
import random

from backend.database import (
    init_db, fetch_all_donors, fetch_all_recipients, fetch_all_volunteers,
    fetch_all_batches, fetch_all_deliveries, insert_batch, update_recipient_demand,
    toggle_recipient_urgency, confirm_delivery, save_deliveries
)
from backend.algorithms.urgency_scorer import calculate_urgency_score
from backend.algorithms.matching_engine import solve_smart_matching
from backend.algorithms.fcfs_matcher import solve_fcfs_matching
from backend.algorithms.route_optimizer import assign_and_optimize_routes
from backend.algorithms.metrics import evaluate_metrics, generate_comparative_benchmark

app = FastAPI(
    title="Smart Food Redistribution Network API",
    description="Algorithmic optimization engine to minimize urban food waste",
    version="1.0.0"
)

# Enable CORS for Vite dev server (port 5173 / localhost)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Startup event: Initialize SQLite database
@app.on_event("startup")
def on_startup():
    init_db(force_reset=False)

# Pydantic Schemas
class DonationCreateRequest(BaseModel):
    donor_id: str
    food_name: str
    food_category: str = "cooked_meal" # cooked_meal, dairy, bakery, produce, packaged
    quantity_kg: float = Field(gt=0, description="Weight in kilograms")
    estimated_servings: Optional[int] = None
    dietary_tag: str = "veg" # veg, non_veg, vegan
    storage_requirement: str = "ambient" # hot, chilled, ambient
    hours_remaining: float = Field(gt=0, description="Hours remaining before expiry")
    total_shelf_life_hours: Optional[float] = 24.0

class DemandUpdateRequest(BaseModel):
    remaining_demand_kg: float = Field(ge=0)
    urgent_request: Optional[bool] = None

# Endpoints

@app.get("/api/health")
def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

@app.get("/api/network")
def get_network_state():
    """Returns the full live state of the urban redistribution network."""
    donors = fetch_all_donors()
    recipients = fetch_all_recipients()
    volunteers = fetch_all_volunteers()
    batches = fetch_all_batches()
    deliveries = fetch_all_deliveries()

    active_batches = [b for b in batches if b.get("status") in ["available", "matched"]]
    total_surplus_kg = sum(b.get("quantity_kg", 0) for b in active_batches)
    total_demand_kg = sum(r.get("remaining_demand_kg", 0) for r in recipients)
    avail_vols = [v for v in volunteers if v.get("is_available")]

    return {
        "donors": donors,
        "recipients": recipients,
        "volunteers": volunteers,
        "batches": batches,
        "deliveries": deliveries,
        "summary": {
            "donors_count": len(donors),
            "recipients_count": len(recipients),
            "volunteers_count": len(volunteers),
            "available_volunteers_count": len(avail_vols),
            "active_batches_count": len(active_batches),
            "total_surplus_kg": round(total_surplus_kg, 1),
            "total_demand_kg": round(total_demand_kg, 1),
            "deliveries_count": len(deliveries)
        }
    }

@app.post("/api/match/smart")
def run_smart_matching_flow():
    """
    Executes the Smart Matching workflow:
    1. Spoilage Urgency Scorer
    2. Bipartite Assignment
    3. Volunteer 2-Opt Routing
    4. Evaluates eco-metrics
    """
    batches = fetch_all_batches()
    recipients = fetch_all_recipients()
    volunteers = fetch_all_volunteers()

    # Consider available surplus batches
    available_batches = [b for b in batches if b.get("status") == "available"]
    total_surplus_kg = sum(b.get("quantity_kg", 0) for b in available_batches)

    matches = solve_smart_matching(available_batches, recipients)
    routes = assign_and_optimize_routes(matches, volunteers)

    # Attach volunteer details back to matches
    for r in routes:
        for d in r["deliveries"]:
            d["volunteer_id"] = r["volunteer_id"]
            d["volunteer_name"] = r["volunteer_name"]

    save_deliveries(matches, algorithm="smart_bipartite")
    metrics = evaluate_metrics(matches, total_surplus_kg, routes, is_fcfs=False)

    return {
        "status": "success",
        "algorithm": "smart_bipartite",
        "matches_count": len(matches),
        "matches": matches,
        "routes": routes,
        "metrics": metrics,
        "message": f"Successfully matched {len(matches)} batches and optimized {len(routes)} volunteer routes."
    }

@app.post("/api/match/fcfs")
def run_fcfs_matching_flow():
    """
    Executes naive baseline First-Come-First-Served matching for comparative benchmarking.
    """
    batches = fetch_all_batches()
    recipients = fetch_all_recipients()

    available_batches = [b for b in batches if b.get("status") == "available"]
    total_surplus_kg = sum(b.get("quantity_kg", 0) for b in available_batches)

    fcfs_matches = solve_fcfs_matching(available_batches, recipients)
    metrics = evaluate_metrics(fcfs_matches, total_surplus_kg, is_fcfs=True)

    return {
        "status": "success",
        "algorithm": "naive_fcfs",
        "matches_count": len(fcfs_matches),
        "matches": fcfs_matches,
        "metrics": metrics,
        "message": f"Completed naive FCFS assignment across {len(fcfs_matches)} batches."
    }

@app.post("/api/match/compare")
def run_benchmark_comparison():
    """
    Runs both Smart and Naive FCFS algorithms on the identical current network state
    and returns a side-by-side benchmark with comparative gain statistics.
    """
    batches = fetch_all_batches()
    recipients = fetch_all_recipients()
    volunteers = fetch_all_volunteers()

    available_batches = [b for b in batches if b.get("status") in ["available", "matched"]]
    # If no batches are currently available, consider all batches for benchmark
    if not available_batches:
        available_batches = batches

    total_surplus_kg = sum(b.get("quantity_kg", 0) for b in available_batches)

    # 1. Smart
    smart_matches = solve_smart_matching(available_batches, recipients)
    smart_routes = assign_and_optimize_routes(smart_matches, volunteers)
    smart_metrics = evaluate_metrics(smart_matches, total_surplus_kg, smart_routes, is_fcfs=False)

    # 2. FCFS
    fcfs_matches = solve_fcfs_matching(available_batches, recipients)
    fcfs_metrics = evaluate_metrics(fcfs_matches, total_surplus_kg, is_fcfs=True)

    benchmark = generate_comparative_benchmark(smart_metrics, fcfs_metrics)
    benchmark["smart_matches"] = smart_matches
    benchmark["fcfs_matches"] = fcfs_matches

    return benchmark

@app.post("/api/donations")
def create_donation(donation: DonationCreateRequest):
    """Adds a new surplus food batch to the network."""
    try:
        new_batch = insert_batch(donation.model_dump())
        return {
            "status": "success",
            "message": f"Surplus '{new_batch['food_name']}' registered successfully",
            "batch": new_batch
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/recipients/{recipient_id}/demand")
def update_demand(recipient_id: str, payload: DemandUpdateRequest):
    """Updates recipient remaining demand and/or urgent status."""
    try:
        update_recipient_demand(recipient_id, payload.remaining_demand_kg, payload.urgent_request)
        return {"status": "success", "message": f"Updated demand for recipient {recipient_id}"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/recipients/{recipient_id}/toggle-urgent")
def toggle_urgent(recipient_id: str):
    """Toggles recipient urgent food request status."""
    try:
        new_val = toggle_recipient_urgency(recipient_id)
        return {"status": "success", "urgent_request": new_val}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/deliveries/{delivery_id}/confirm")
def confirm_delivery_receipt(delivery_id: str):
    """Confirms delivery arrival and closes the redistribution loop."""
    try:
        confirm_delivery(delivery_id)
        return {"status": "success", "message": f"Delivery {delivery_id} marked as delivered."}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/simulate/spike")
def simulate_surplus_spike():
    """
    Simulates a sudden surge of perishable surplus food
    (e.g., large corporate gala ends, wedding banquet overage, evening bakery close).
    """
    donors = fetch_all_donors()
    if not donors:
        raise HTTPException(status_code=400, detail="No donors available to generate spike")

    spike_templates = [
        {
            "food_name": "Gala Banquet Gourmet Curry & Naan",
            "food_category": "cooked_meal",
            "quantity_kg": 40.0,
            "dietary_tag": "non_veg",
            "storage_requirement": "hot",
            "hours_remaining": 1.4,
            "total_shelf_life_hours": 3.0
        },
        {
            "food_name": "Evening Artisan Patisserie & Quiches",
            "food_category": "bakery",
            "quantity_kg": 25.0,
            "dietary_tag": "veg",
            "storage_requirement": "ambient",
            "hours_remaining": 3.0,
            "total_shelf_life_hours": 10.0
        },
        {
            "food_name": "Chilled Organic Berry & Dairy Bowls",
            "food_category": "dairy",
            "quantity_kg": 30.0,
            "dietary_tag": "veg",
            "storage_requirement": "chilled",
            "hours_remaining": 2.0,
            "total_shelf_life_hours": 6.0
        }
    ]

    added = []
    for item in spike_templates:
        chosen_donor = random.choice(donors)
        payload = dict(item)
        payload["donor_id"] = chosen_donor["id"]
        res = insert_batch(payload)
        added.append(res)

    return {
        "status": "success",
        "message": f"Injected {len(added)} urgent surplus batches into the network",
        "batches": added
    }

@app.post("/api/reset")
def reset_network_state():
    """Resets the network back to pristine default pre-seeded state."""
    init_db(force_reset=True)
    return {"status": "success", "message": "Network restored to baseline seed state."}


# Serve built React frontend on the same FastAPI port for a single unified dashboard
FRONTEND_DIST_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")
)
FRONTEND_ASSETS_DIR = os.path.join(FRONTEND_DIST_DIR, "assets")

if os.path.isdir(FRONTEND_ASSETS_DIR):
    app.mount("/assets", StaticFiles(directory=FRONTEND_ASSETS_DIR), name="assets")


@app.get("/", include_in_schema=False)
def serve_dashboard_root():
    """Serves the unified React frontend dashboard at root."""
    index_path = os.path.join(FRONTEND_DIST_DIR, "index.html")
    if os.path.isfile(index_path):
        return FileResponse(index_path)
    return {
        "status": "running",
        "message": "Backend API is running. Build frontend/dist to serve the dashboard here.",
        "docs": "/docs",
    }


@app.get("/{full_path:path}", include_in_schema=False)
def serve_dashboard_spa(full_path: str):
    """Serves static frontend files or falls back to index.html for SPA routes."""
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="API endpoint not found")

    if os.path.isdir(FRONTEND_DIST_DIR):
        candidate = os.path.abspath(os.path.join(FRONTEND_DIST_DIR, full_path))
        if candidate.startswith(FRONTEND_DIST_DIR + os.sep) and os.path.isfile(candidate):
            return FileResponse(candidate)
        index_path = os.path.join(FRONTEND_DIST_DIR, "index.html")
        if os.path.isfile(index_path):
            return FileResponse(index_path)

    raise HTTPException(status_code=404, detail="Not Found")
