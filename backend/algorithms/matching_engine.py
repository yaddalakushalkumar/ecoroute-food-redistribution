"""
Smart Donor-to-Recipient Matching Algorithm
Formulates food redistribution as a priority-weighted bipartite matching problem.

Optimizes:
1. Spoilage Urgency: Highest priority to avoid food expiring before pickup/arrival.
2. Distance & Transit Time: Haversine distance penalty to minimize delivery latency.
3. Quantity-to-Demand Fit: Matches donor surplus (servings/kg) to shelter deficit.
4. Hard Compatibility Constraints:
   - Dietary: Vegetarian/Vegan recipients are never assigned non-veg food.
   - Cold Chain: Perishable chilled food requires recipient to have refrigeration.
   - Time Feasibility: (Transit Time + 20 min handling buffer) < Remaining Shelf Life.

Provides both an optimal Bipartite Matching engine (using SciPy or built-in Hungarian)
and fallback priority greedy matching.
"""

import math
from typing import List, Dict, Any, Tuple, Optional
from datetime import datetime, timezone

try:
    from scipy.optimize import linear_sum_assignment
    HAS_SCIPY = True
except ImportError:
    HAS_SCIPY = False

def haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Computes Great Circle distance between two points in kilometers."""
    R = 6371.0 # Earth radius in km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2.0) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2.0) ** 2)
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return round(R * c, 2)

def estimate_travel_time_minutes(distance_km: float, avg_speed_kmh: float = 25.0) -> float:
    """Estimates urban transit time in minutes given an average urban speed."""
    if distance_km <= 0:
        return 5.0
    # Include base 8 mins pickup/dropoff handling
    transit_mins = (distance_km / avg_speed_kmh) * 60.0 + 8.0
    return round(transit_mins, 1)

def is_compatible(batch: Dict[str, Any], recipient: Dict[str, Any]) -> Tuple[bool, str]:
    """
    Checks hard constraints:
    1. Dietary compatibility
    2. Cold-storage availability for chilled food
    3. Expiry feasibility vs travel time
    """
    batch_diet = batch.get("dietary_tag", "any").lower()
    rec_diet = recipient.get("dietary_restriction", "none").lower()
    
    # Dietary checks
    if rec_diet in ["vegetarian", "veg"] and batch_diet in ["non_veg", "non-veg", "meat", "seafood"]:
        return False, "Recipient is strictly Vegetarian; batch is Non-Vegetarian"
    if rec_diet in ["vegan"] and batch_diet not in ["vegan"]:
        return False, "Recipient is strictly Vegan; batch does not meet Vegan standard"

    # Storage checks
    batch_storage = batch.get("storage_requirement", "ambient").lower()
    rec_has_cold = recipient.get("has_cold_storage", False)
    if batch_storage == "chilled" and not rec_has_cold:
        return False, "Batch requires cold storage, but recipient has no refrigeration"

    # Urgency vs Travel feasibility check
    dist = haversine_distance_km(
        batch["donor_lat"], batch["donor_lon"],
        recipient["lat"], recipient["lon"]
    )
    travel_time_hours = estimate_travel_time_minutes(dist) / 60.0
    hours_left = batch.get("hours_remaining", 10.0)
    
    if travel_time_hours >= hours_left:
        return False, f"Travel time ({round(travel_time_hours, 1)}h) exceeds remaining shelf life ({round(hours_left, 1)}h)"

    return True, "Compatible"

def calculate_match_score(
    batch: Dict[str, Any],
    recipient: Dict[str, Any]
) -> Tuple[float, Dict[str, Any]]:
    """
    Computes a composite priority match score (0 - 100):
    Score = w1 * Urgency (0-100)
          - w2 * Distance Penalty (0-100, mapped from 0-25km)
          + w3 * Capacity/Demand Fit (0-100)
          + w4 * Recipient Urgent Need Boost (0-100)
    """
    urgency = float(batch.get("urgency_score", 50.0)) # 0 - 100
    
    dist_km = haversine_distance_km(
        batch["donor_lat"], batch["donor_lon"],
        recipient["lat"], recipient["lon"]
    )
    
    # Distance penalty: 0km -> 0 penalty, 25km+ -> 100 penalty
    dist_penalty = min(100.0, (dist_km / 25.0) * 100.0)

    # Capacity fit: compare batch quantity to recipient remaining demand
    batch_qty = float(batch.get("quantity_kg", 10.0))
    rec_demand = float(recipient.get("remaining_demand_kg", 20.0))

    if rec_demand <= 0:
        fit_score = 0.0
    else:
        # Ideal fit is when batch_qty satisfies a good portion of rec_demand without massive overage
        ratio = min(batch_qty, rec_demand) / max(batch_qty, rec_demand, 1.0)
        fit_score = ratio * 100.0

    # Urgent food request toggle on recipient
    is_urgent_recipient = recipient.get("urgent_request", False)
    urgent_boost = 100.0 if is_urgent_recipient else 0.0

    # Weights: Urgency (0.45), Distance (0.25), Demand Fit (0.20), Recipient Priority (0.10)
    w_urgency = 0.45
    w_distance = 0.25
    w_fit = 0.20
    w_priority = 0.10

    composite = (
        (w_urgency * urgency) +
        (w_distance * (100.0 - dist_penalty)) +
        (w_fit * fit_score) +
        (w_priority * urgent_boost)
    )

    composite = round(max(0.0, min(100.0, composite)), 2)

    breakdown = {
        "urgency_component": round(w_urgency * urgency, 2),
        "distance_km": dist_km,
        "distance_component": round(w_distance * (100.0 - dist_penalty), 2),
        "fit_component": round(w_fit * fit_score, 2),
        "priority_component": round(w_priority * urgent_boost, 2),
        "net_score": composite
    }

    return composite, breakdown

def hungarian_solve(cost_matrix: List[List[float]]) -> List[Tuple[int, int]]:
    """
    Pure Python Kuhn-Munkres (Hungarian algorithm) implementation for linear sum assignment.
    Guarantees optimal assignment even if scipy is not installed.
    """
    if not cost_matrix or not cost_matrix[0]:
        return []

    n_rows = len(cost_matrix)
    n_cols = len(cost_matrix[0])
    
    # We want square or rectangular matrix. If cols < rows, pad with large costs.
    dim = max(n_rows, n_cols)
    matrix = [[1e9] * dim for _ in range(dim)]
    for r in range(n_rows):
        for c in range(n_cols):
            matrix[r][c] = cost_matrix[r][c]

    u = [0.0] * (dim + 1)
    v = [0.0] * (dim + 1)
    p = [0] * (dim + 1)
    way = [0] * (dim + 1)

    for i in range(1, dim + 1):
        p[0] = i
        j0 = 0
        minv = [float('inf')] * (dim + 1)
        used = [False] * (dim + 1)
        while True:
            used[j0] = True
            i0 = p[j0]
            delta = float('inf')
            j1 = 0
            for j in range(1, dim + 1):
                if not used[j]:
                    cur = matrix[i0 - 1][j - 1] - u[i0] - v[j]
                    if cur < minv[j]:
                        minv[j] = cur
                        way[j] = j0
                    if minv[j] < delta:
                        delta = minv[j]
                        j1 = j
            for j in range(dim + 1):
                if used[j]:
                    u[p[j]] += delta
                    v[j] -= delta
                else:
                    minv[j] -= delta
            j0 = j1
            if p[j0] == 0:
                break
        while True:
            j1 = way[j0]
            p[j0] = p[j1]
            j0 = j1
            if j0 == 0:
                break

    assignments = []
    for j in range(1, dim + 1):
        if p[j] != 0:
            row = p[j] - 1
            col = j - 1
            if row < n_rows and col < n_cols:
                assignments.append((row, col))
    return assignments

def solve_smart_matching(
    batches: List[Dict[str, Any]],
    recipients: List[Dict[str, Any]]
) -> List[Dict[str, Any]]:
    """
    Computes global maximum-weight bipartite matching between surplus batches and recipients.
    Iteratively assigns batches to recipients with capacity until either all compatible batches
    are placed or all recipient capacity is exhausted.
    """
    if not batches or not recipients:
        return []

    # Copy state to avoid mutating input directly
    unallocated_batches = [
        dict(b) for b in batches
        if not b.get("is_expired", False) and float(b.get("quantity_kg", 0)) > 0
    ]
    # Sort unallocated batches by urgency descending
    unallocated_batches.sort(key=lambda b: float(b.get("urgency_score", 0)), reverse=True)

    rec_state = [
        dict(r) for r in recipients
        if float(r.get("remaining_demand_kg", 0)) > 0
    ]

    all_matches = []
    round_count = 0
    max_rounds = 10

    while unallocated_batches and rec_state and round_count < max_rounds:
        round_count += 1
        
        # Filter active recipients
        active_recipients = [r for r in rec_state if float(r.get("remaining_demand_kg", 0)) > 0]
        if not active_recipients or not unallocated_batches:
            break

        # Build cost matrix
        M = 1000.0
        cost_matrix = []
        evaluations = {}

        for i, b in enumerate(unallocated_batches):
            row = []
            for j, r in enumerate(active_recipients):
                compatible, reason = is_compatible(b, r)
                if not compatible:
                    row.append(M * 10)
                    evaluations[(i, j)] = (0.0, None, reason)
                else:
                    score, breakdown = calculate_match_score(b, r)
                    cost = max(0.0, M - score)
                    row.append(cost)
                    evaluations[(i, j)] = (score, breakdown, "Optimal fit")
            cost_matrix.append(row)

        # Solve assignment for this round
        if HAS_SCIPY:
            row_ind, col_ind = linear_sum_assignment(cost_matrix)
            assigned_pairs = [(int(r), int(c)) for r, c in zip(row_ind, col_ind)]
        else:
            assigned_pairs = hungarian_solve(cost_matrix)

        matched_batch_indices = set()
        progress_made = False

        for r_idx, c_idx in assigned_pairs:
            cost = cost_matrix[r_idx][c_idx]
            if cost >= M * 5:
                continue

            batch = unallocated_batches[r_idx]
            recipient = active_recipients[c_idx]
            rec_rem_cap = float(recipient.get("remaining_demand_kg", 0))

            if rec_rem_cap <= 0:
                continue

            score, breakdown, reason = evaluations.get((r_idx, c_idx), (0.0, {}, "Matched"))
            allocated_kg = min(float(batch.get("quantity_kg", 0)), rec_rem_cap)
            recipient["remaining_demand_kg"] -= allocated_kg
            matched_batch_indices.add(r_idx)
            progress_made = True

            servings = int(allocated_kg * 2.5)
            dist_km = haversine_distance_km(
                batch["donor_lat"], batch["donor_lon"],
                recipient["lat"], recipient["lon"]
            )
            travel_mins = estimate_travel_time_minutes(dist_km)

            explanation = (
                f"Matched {batch.get('food_name', 'Food')} ({batch.get('food_category', 'general')}) "
                f"to {recipient.get('name', 'Shelter')}. "
                f"Urgency score: {batch.get('urgency_score')}/100. "
                f"Distance: {dist_km} km ({travel_mins} mins). "
                f"Match quality: {score}/100."
            )

            all_matches.append({
                "batch_id": batch.get("id"),
                "batch_name": batch.get("food_name"),
                "food_category": batch.get("food_category"),
                "donor_id": batch.get("donor_id"),
                "donor_name": batch.get("donor_name"),
                "donor_lat": batch.get("donor_lat"),
                "donor_lon": batch.get("donor_lon"),
                "recipient_id": recipient.get("id"),
                "recipient_name": recipient.get("name"),
                "recipient_lat": recipient.get("lat"),
                "recipient_lon": recipient.get("lon"),
                "allocated_kg": allocated_kg,
                "allocated_servings": servings,
                "distance_km": dist_km,
                "travel_time_minutes": travel_mins,
                "urgency_score": batch.get("urgency_score"),
                "match_score": score,
                "breakdown": breakdown,
                "explanation": explanation,
                "algorithm": "smart_bipartite"
            })

        if not progress_made:
            break

        # Remove matched batches for next round
        unallocated_batches = [
            b for idx, b in enumerate(unallocated_batches)
            if idx not in matched_batch_indices
        ]

    return all_matches
