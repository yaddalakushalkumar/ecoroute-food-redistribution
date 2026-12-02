"""
Naive Baseline Matcher: First-Come-First-Served (FCFS)
Simulates unoptimized traditional redistribution:
- Iterates donations strictly in creation order (FIFO).
- Pairs with the first recipient with open capacity, ignoring urgency, shelf life,
  or distance optimization.
- Does not check transit deadlines: if food reaches the shelter after its expiry
  due to excessive distance, it expires in transit and counts as wasted food.
- Used to benchmark against the Smart Bipartite + Route Optimizer.
"""

from typing import List, Dict, Any
from backend.algorithms.matching_engine import haversine_distance_km, estimate_travel_time_minutes

def solve_fcfs_matching(
    batches: List[Dict[str, Any]],
    recipients: List[Dict[str, Any]]
) -> List[Dict[str, Any]]:
    """
    Executes naive first-come-first-served matching.
    """
    matches = []
    
    # Copy recipients to track remaining capacity naively
    rec_state = []
    for r in recipients:
        rec_state.append({
            "id": r["id"],
            "name": r["name"],
            "lat": r["lat"],
            "lon": r["lon"],
            "remaining_demand_kg": float(r.get("remaining_demand_kg", 0)),
            "has_cold_storage": r.get("has_cold_storage", False),
            "dietary_restriction": r.get("dietary_restriction", "none").lower()
        })

    # Sort strictly by creation_time or batch id (FIFO order)
    fifo_batches = sorted(batches, key=lambda b: str(b.get("created_at", b.get("id"))))

    for b in fifo_batches:
        if b.get("is_expired", False) or float(b.get("quantity_kg", 0)) <= 0:
            continue

        b_qty = float(b.get("quantity_kg", 0))
        b_hours = float(b.get("hours_remaining", 12.0))
        b_storage = b.get("storage_requirement", "ambient").lower()

        # Find first recipient that has positive demand
        matched_recipient = None
        for r in rec_state:
            if r["remaining_demand_kg"] > 0:
                matched_recipient = r
                break

        if not matched_recipient:
            continue

        allocated_kg = min(b_qty, matched_recipient["remaining_demand_kg"])
        matched_recipient["remaining_demand_kg"] -= allocated_kg

        dist_km = haversine_distance_km(
            b["donor_lat"], b["donor_lon"],
            matched_recipient["lat"], matched_recipient["lon"]
        )
        travel_mins = estimate_travel_time_minutes(dist_km)
        travel_hours = travel_mins / 60.0

        # In naive matching, if travel time exceeds shelf life or if chilled food has no cold storage,
        # it counts as spoiled upon arrival!
        spoiled_in_transit = False
        spoil_reason = None
        if travel_hours >= b_hours:
            spoiled_in_transit = True
            spoil_reason = f"Expired during long transit ({round(travel_hours, 1)}h > {round(b_hours, 1)}h shelf life)"
        elif b_storage == "chilled" and not matched_recipient["has_cold_storage"]:
            spoiled_in_transit = True
            spoil_reason = "Cold chain breach (recipient lacks refrigeration)"

        matches.append({
            "batch_id": b.get("id"),
            "batch_name": b.get("food_name"),
            "food_category": b.get("food_category"),
            "donor_id": b.get("donor_id"),
            "donor_name": b.get("donor_name"),
            "donor_lat": b.get("donor_lat"),
            "donor_lon": b.get("donor_lon"),
            "recipient_id": matched_recipient["id"],
            "recipient_name": matched_recipient["name"],
            "recipient_lat": matched_recipient["lat"],
            "recipient_lon": matched_recipient["lon"],
            "allocated_kg": allocated_kg,
            "allocated_servings": int(allocated_kg * 2.5),
            "distance_km": dist_km,
            "travel_time_minutes": travel_mins,
            "spoiled_in_transit": spoiled_in_transit,
            "spoil_reason": spoil_reason,
            "algorithm": "naive_fcfs",
            "explanation": f"Assigned to {matched_recipient['name']} simply because it was first in line."
        })

    return matches
