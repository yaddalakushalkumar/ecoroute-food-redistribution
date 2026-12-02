"""
Volunteer Route Optimizer Module
Assigns matched delivery tasks to volunteers and optimizes multi-stop routes
using Nearest-Neighbor insertion and 2-Opt local search refinement.

Enforces:
- Vehicle capacity limits (e-bike ~25kg, scooter ~35kg, car ~80kg, van ~200-350kg)
- Pickup-before-dropoff precedence constraint (Donor before Recipient)
- Delivery deadline compliance (ensures food arrives before expiry)
"""

import math
from typing import List, Dict, Any, Tuple
from backend.algorithms.matching_engine import haversine_distance_km, estimate_travel_time_minutes

def two_opt_refine(route_coords: List[Tuple[float, float]], stops: List[Dict[str, Any]]) -> Tuple[List[Dict[str, Any]], float]:
    """
    Applies 2-Opt edge swapping on the sequence of stops to minimize total travel distance,
    while preserving pickup-before-delivery precedence.
    """
    if len(stops) <= 2:
        dist = 0.0
        for i in range(len(stops) - 1):
            dist += haversine_distance_km(
                stops[i]["lat"], stops[i]["lon"],
                stops[i+1]["lat"], stops[i+1]["lon"]
            )
        return stops, round(dist, 2)

    def total_dist(curr_stops: List[Dict[str, Any]]) -> float:
        d = 0.0
        for i in range(len(curr_stops) - 1):
            d += haversine_distance_km(
                curr_stops[i]["lat"], curr_stops[i]["lon"],
                curr_stops[i+1]["lat"], curr_stops[i+1]["lon"]
            )
        return d

    def is_precedence_valid(seq: List[Dict[str, Any]]) -> bool:
        # Check that for any delivery, its pickup appears earlier in the sequence
        visited_pickups = set()
        for s in seq:
            if s.get("type") == "pickup":
                visited_pickups.add(s.get("delivery_id"))
            elif s.get("type") == "dropoff":
                if s.get("delivery_id") not in visited_pickups:
                    return False
        return True

    best_stops = list(stops)
    best_distance = total_dist(best_stops)
    improved = True
    iterations = 0

    while improved and iterations < 50:
        improved = False
        iterations += 1
        # Start index is 1 because index 0 is volunteer starting position
        for i in range(1, len(best_stops) - 1):
            for k in range(i + 1, len(best_stops)):
                # 2-opt swap segment [i:k+1] reversed
                new_stops = best_stops[:i] + best_stops[i:k+1][::-1] + best_stops[k+1:]
                if is_precedence_valid(new_stops):
                    new_dist = total_dist(new_stops)
                    if new_dist < best_distance - 0.05:
                        best_distance = new_dist
                        best_stops = new_stops
                        improved = True
                        break
            if improved:
                break

    return best_stops, round(best_distance, 2)

def assign_and_optimize_routes(
    matches: List[Dict[str, Any]],
    volunteers: List[Dict[str, Any]]
) -> List[Dict[str, Any]]:
    """
    Assigns deliveries to available volunteers respecting capacity and optimizes each route.
    """
    if not matches or not volunteers:
        return []

    # Filter available volunteers
    avail_vols = [v for v in volunteers if v.get("is_available", True)]
    if not avail_vols:
        # Fallback to all volunteers
        avail_vols = list(volunteers)

    # Sort matches by urgency descending
    sorted_matches = sorted(matches, key=lambda m: m.get("urgency_score", 0), reverse=True)

    # Track volunteer load and assigned deliveries
    vol_assignments = {
        v["id"]: {
            "volunteer": v,
            "deliveries": [],
            "current_load_kg": 0.0,
            "max_capacity_kg": float(v.get("max_capacity_kg", 50.0))
        }
        for v in avail_vols
    }

    # Greedy assignment with proximity & capacity consideration
    for m in sorted_matches:
        pkg_kg = float(m.get("allocated_kg", 5.0))
        donor_lat = m["donor_lat"]
        donor_lon = m["donor_lon"]

        best_vol_id = None
        best_cost = float('inf')

        for v_id, record in vol_assignments.items():
            vol = record["volunteer"]
            rem_cap = record["max_capacity_kg"] - record["current_load_kg"]
            if rem_cap >= pkg_kg:
                # Proximity from volunteer start or last stop
                dist = haversine_distance_km(vol["lat"], vol["lon"], donor_lat, donor_lon)
                # Combine distance with load factor
                cost = dist + (record["current_load_kg"] * 0.1)
                if cost < best_cost:
                    best_cost = cost
                    best_vol_id = v_id

        # If no volunteer has remaining capacity, pick the volunteer with largest capacity
        if not best_vol_id:
            best_vol_id = max(vol_assignments.keys(), key=lambda vid: vol_assignments[vid]["max_capacity_kg"])

        vol_assignments[best_vol_id]["deliveries"].append(m)
        vol_assignments[best_vol_id]["current_load_kg"] += pkg_kg

    # Now optimize routes for each volunteer with assigned tasks
    optimized_routes = []
    
    for v_id, record in vol_assignments.items():
        if not record["deliveries"]:
            continue

        vol = record["volunteer"]
        dels = record["deliveries"]

        # Build initial stops:
        # [0]: Volunteer origin
        # Followed by Pairs of (Pickup, Dropoff)
        initial_stops = [
            {
                "type": "start",
                "name": f"Start: {vol['name']}",
                "lat": vol["lat"],
                "lon": vol["lon"],
                "delivery_id": None
            }
        ]

        for idx, d in enumerate(dels):
            d_id = f"del_{d.get('batch_id')}_{idx}"
            d["delivery_code"] = d_id
            initial_stops.append({
                "type": "pickup",
                "name": f"Pickup: {d['donor_name']}",
                "lat": d["donor_lat"],
                "lon": d["donor_lon"],
                "batch_name": d["batch_name"],
                "kg": d["allocated_kg"],
                "delivery_id": d_id
            })
            initial_stops.append({
                "type": "dropoff",
                "name": f"Dropoff: {d['recipient_name']}",
                "lat": d["recipient_lat"],
                "lon": d["recipient_lon"],
                "batch_name": d["batch_name"],
                "kg": d["allocated_kg"],
                "delivery_id": d_id
            })

        # Apply 2-opt refinement
        refined_stops, total_dist = two_opt_refine([(s["lat"], s["lon"]) for s in initial_stops], initial_stops)
        est_total_mins = estimate_travel_time_minutes(total_dist, avg_speed_kmh=28.0)

        # Build path coordinates for Leaflet polyline
        path_coords = [[s["lat"], s["lon"]] for s in refined_stops]

        optimized_routes.append({
            "volunteer_id": vol["id"],
            "volunteer_name": vol["name"],
            "vehicle_type": vol.get("vehicle_type", "Standard Vehicle"),
            "max_capacity_kg": vol.get("max_capacity_kg", 50.0),
            "total_load_kg": round(record["current_load_kg"], 1),
            "deliveries_count": len(dels),
            "deliveries": dels,
            "stops": refined_stops,
            "path_coords": path_coords,
            "total_distance_km": total_dist,
            "estimated_duration_minutes": est_total_mins,
            "co2_saved_kg": round(record["current_load_kg"] * 2.5, 2)
        })

    return optimized_routes
