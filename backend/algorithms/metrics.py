"""
Metrics & Impact Evaluator Module
Quantifies and compares performance between:
- Smart Algorithm (Urgency Scorer + Bipartite Matching + 2-Opt Routing)
- Naive Baseline (First-Come-First-Served)

Metrics computed:
- Total Food Rescued (kg)
- Total Meals Saved (1 kg ≈ 2.5 meals)
- Spoilage Prevented Rate (%)
- Total Distance Traveled (km)
- Average Delivery / Dispatch Time (minutes)
- Estimated CO2 Avoided (kg CO2e, standard EPA/WRI factor: 2.5 kg CO2e per kg food diverted from landfill)
"""

from typing import List, Dict, Any

CO2_FACTOR_PER_KG = 2.5 # kg CO2e prevented per kg food saved

def evaluate_metrics(
    matches: List[Dict[str, Any]],
    total_surplus_kg: float,
    routes: List[Dict[str, Any]] = None,
    is_fcfs: bool = False
) -> Dict[str, Any]:
    """
    Computes sustainability, logistical, and waste prevention metrics.
    """
    if not matches:
        return {
            "total_rescued_kg": 0.0,
            "total_meals_saved": 0,
            "spoilage_prevented_pct": 0.0,
            "total_spoiled_kg": total_surplus_kg,
            "total_distance_km": 0.0,
            "avg_delivery_time_mins": 0.0,
            "co2_saved_kg": 0.0,
            "matches_count": 0,
            "spoiled_count": 0
        }

    valid_rescued_kg = 0.0
    spoiled_kg = 0.0
    total_distance = 0.0
    total_travel_time = 0.0
    spoiled_count = 0
    valid_count = 0

    for m in matches:
        kg = float(m.get("allocated_kg", 0))
        dist = float(m.get("distance_km", 0))
        time_mins = float(m.get("travel_time_minutes", 0))

        if is_fcfs and m.get("spoiled_in_transit", False):
            spoiled_kg += kg
            spoiled_count += 1
            total_distance += dist
            total_travel_time += time_mins
        else:
            valid_rescued_kg += kg
            valid_count += 1
            total_distance += dist
            total_travel_time += time_mins

    # If routes are provided (from route optimizer), use the 2-opt optimized total distance
    if routes and not is_fcfs:
        total_distance = sum(r.get("total_distance_km", 0) for r in routes)
        total_travel_time = sum(r.get("estimated_duration_minutes", 0) for r in routes)

    spoilage_prevented_pct = 0.0
    if total_surplus_kg > 0:
        spoilage_prevented_pct = round((valid_rescued_kg / total_surplus_kg) * 100.0, 1)

    avg_delivery_time = 0.0
    total_events = len(matches)
    if total_events > 0:
        avg_delivery_time = round(total_travel_time / total_events, 1)

    co2_saved = round(valid_rescued_kg * CO2_FACTOR_PER_KG, 2)
    meals_saved = int(valid_rescued_kg * 2.5)

    return {
        "total_rescued_kg": round(valid_rescued_kg, 1),
        "total_meals_saved": meals_saved,
        "spoilage_prevented_pct": min(100.0, max(0.0, spoilage_prevented_pct)),
        "total_spoiled_kg": round(spoiled_kg + (total_surplus_kg - valid_rescued_kg - spoiled_kg), 1),
        "total_distance_km": round(total_distance, 1),
        "avg_delivery_time_mins": avg_delivery_time,
        "co2_saved_kg": co2_saved,
        "matches_count": valid_count,
        "spoiled_count": spoiled_count
    }

def generate_comparative_benchmark(
    smart_metrics: Dict[str, Any],
    fcfs_metrics: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Computes comparative gain percentages showing the advantage of the Smart Algorithm.
    """
    smart_rescued = smart_metrics["total_rescued_kg"]
    fcfs_rescued = fcfs_metrics["total_rescued_kg"]

    rescue_gain_kg = round(smart_rescued - fcfs_rescued, 1)
    rescue_gain_pct = 0.0
    if fcfs_rescued > 0:
        rescue_gain_pct = round(((smart_rescued - fcfs_rescued) / fcfs_rescued) * 100.0, 1)
    elif smart_rescued > 0:
        rescue_gain_pct = 100.0

    time_saved_mins = round(fcfs_metrics["avg_delivery_time_mins"] - smart_metrics["avg_delivery_time_mins"], 1)
    dist_saved_km = round(fcfs_metrics["total_distance_km"] - smart_metrics["total_distance_km"], 1)
    co2_gain_kg = round(smart_metrics["co2_saved_kg"] - fcfs_metrics["co2_saved_kg"], 2)

    return {
        "smart": smart_metrics,
        "fcfs": fcfs_metrics,
        "differential": {
            "additional_food_rescued_kg": rescue_gain_kg,
            "food_rescue_improvement_pct": rescue_gain_pct,
            "delivery_time_reduction_mins": time_saved_mins,
            "transit_distance_saved_km": dist_saved_km,
            "additional_co2_avoided_kg": co2_gain_kg
        },
        "chart_data": [
            {
                "metric": "Food Rescued (kg)",
                "Smart Engine": smart_metrics["total_rescued_kg"],
                "Naive FCFS": fcfs_metrics["total_rescued_kg"]
            },
            {
                "metric": "Meals Provided",
                "Smart Engine": smart_metrics["total_meals_saved"],
                "Naive FCFS": fcfs_metrics["total_meals_saved"]
            },
            {
                "metric": "Waste Prevented (%)",
                "Smart Engine": smart_metrics["spoilage_prevented_pct"],
                "Naive FCFS": fcfs_metrics["spoilage_prevented_pct"]
            },
            {
                "metric": "CO2 Avoided (kg)",
                "Smart Engine": smart_metrics["co2_saved_kg"],
                "Naive FCFS": fcfs_metrics["co2_saved_kg"]
            },
            {
                "metric": "Avg Transit (mins)",
                "Smart Engine": smart_metrics["avg_delivery_time_mins"],
                "Naive FCFS": fcfs_metrics["avg_delivery_time_mins"]
            }
        ]
    }
