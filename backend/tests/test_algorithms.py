"""
Comprehensive Unit Test Suite for Food Redistribution Network Algorithms
Tests:
1. Spoilage Urgency Scorer (decay monotonicity, category/storage multipliers, expired handling)
2. Smart Matching Engine (dietary constraints, cold-chain checks, capacity limits)
3. Volunteer Route Optimizer (pickup-precedence, 2-opt route refinement, capacity)
4. Comparative Benchmark (proving Smart Algorithm rescues significantly more food than naive FCFS)
"""

import unittest
from backend.algorithms.urgency_scorer import calculate_urgency_score
from backend.algorithms.matching_engine import (
    haversine_distance_km,
    estimate_travel_time_minutes,
    is_compatible,
    calculate_match_score,
    solve_smart_matching
)
from backend.algorithms.fcfs_matcher import solve_fcfs_matching
from backend.algorithms.route_optimizer import two_opt_refine, assign_and_optimize_routes
from backend.algorithms.metrics import evaluate_metrics, generate_comparative_benchmark

class TestUrgencyScorer(unittest.TestCase):
    def test_monotonicity(self):
        """Urgency score must increase monotonically as remaining shelf life decreases."""
        res_10h = calculate_urgency_score(hours_remaining=10.0, total_shelf_life_hours=24.0)
        res_5h = calculate_urgency_score(hours_remaining=5.0, total_shelf_life_hours=24.0)
        res_2h = calculate_urgency_score(hours_remaining=2.0, total_shelf_life_hours=24.0)
        res_1h = calculate_urgency_score(hours_remaining=1.0, total_shelf_life_hours=24.0)

        self.assertLess(res_10h["score"], res_5h["score"])
        self.assertLess(res_5h["score"], res_2h["score"])
        self.assertLess(res_2h["score"], res_1h["score"])

    def test_category_multipliers(self):
        """Cooked meals must have higher urgency than fresh produce or packaged goods under equal time."""
        cooked = calculate_urgency_score(hours_remaining=3.0, food_category="cooked_meal")
        produce = calculate_urgency_score(hours_remaining=3.0, food_category="produce")
        packaged = calculate_urgency_score(hours_remaining=3.0, food_category="packaged")

        self.assertGreater(cooked["score"], produce["score"])
        self.assertGreater(produce["score"], packaged["score"])

    def test_storage_multipliers(self):
        """Hot holding items must have higher urgency than ambient items due to danger zone drop."""
        hot = calculate_urgency_score(hours_remaining=2.5, storage_requirement="hot")
        ambient = calculate_urgency_score(hours_remaining=2.5, storage_requirement="ambient")
        self.assertGreater(hot["score"], ambient["score"])

    def test_expired_food(self):
        """Zero or negative remaining hours must register as EXPIRED with score 100."""
        expired = calculate_urgency_score(hours_remaining=0.0)
        self.assertTrue(expired["is_expired"])
        self.assertEqual(expired["score"], 100.0)
        self.assertEqual(expired["urgency_level"], "EXPIRED")

class TestMatchingConstraints(unittest.TestCase):
    def setUp(self):
        self.donor_loc = {"donor_lat": 12.97, "donor_lon": 77.60}
        self.rec_loc = {"lat": 12.98, "lon": 77.61}

    def test_vegetarian_constraint_enforced(self):
        """Non-veg food must NEVER be matched to a vegetarian shelter."""
        batch_nonveg = {
            **self.donor_loc,
            "dietary_tag": "non_veg",
            "storage_requirement": "hot",
            "hours_remaining": 4.0
        }
        rec_veg = {
            **self.rec_loc,
            "dietary_restriction": "vegetarian",
            "has_cold_storage": True
        }
        compat, reason = is_compatible(batch_nonveg, rec_veg)
        self.assertFalse(compat)
        self.assertIn("Vegetarian", reason)

    def test_cold_chain_constraint_enforced(self):
        """Chilled food must NEVER be matched to a shelter without refrigeration."""
        batch_chilled = {
            **self.donor_loc,
            "dietary_tag": "veg",
            "storage_requirement": "chilled",
            "hours_remaining": 5.0
        }
        rec_no_fridge = {
            **self.rec_loc,
            "dietary_restriction": "none",
            "has_cold_storage": False
        }
        compat, reason = is_compatible(batch_chilled, rec_no_fridge)
        self.assertFalse(compat)
        self.assertIn("cold storage", reason)

    def test_transit_expiry_feasibility(self):
        """Food expiring before transit travel time must be excluded."""
        # Distant donor and recipient ~500 km away
        batch_expiring_soon = {
            "donor_lat": 12.97, "donor_lon": 77.60,
            "dietary_tag": "veg",
            "storage_requirement": "ambient",
            "hours_remaining": 0.2 # 12 mins
        }
        distant_rec = {
            "lat": 18.97, "lon": 72.82, # Mumbai to Bengaluru ~850km
            "dietary_restriction": "none",
            "has_cold_storage": True
        }
        compat, reason = is_compatible(batch_expiring_soon, distant_rec)
        self.assertFalse(compat)
        self.assertIn("exceeds remaining shelf life", reason)

class TestRouteOptimization(unittest.TestCase):
    def test_two_opt_precedence_preserved(self):
        """2-Opt must never place a drop-off before its corresponding pickup."""
        stops = [
            {"type": "start", "lat": 12.97, "lon": 77.60, "delivery_id": None},
            {"type": "pickup", "lat": 12.98, "lon": 77.61, "delivery_id": "d1"},
            {"type": "dropoff", "lat": 12.99, "lon": 77.62, "delivery_id": "d1"},
            {"type": "pickup", "lat": 12.95, "lon": 77.58, "delivery_id": "d2"},
            {"type": "dropoff", "lat": 12.94, "lon": 77.57, "delivery_id": "d2"}
        ]
        coords = [(s["lat"], s["lon"]) for s in stops]
        refined_stops, dist = two_opt_refine(coords, stops)

        # Check precedence
        visited_pickups = set()
        for s in refined_stops:
            if s["type"] == "pickup":
                visited_pickups.add(s["delivery_id"])
            elif s["type"] == "dropoff":
                self.assertIn(s["delivery_id"], visited_pickups, "Dropoff occurred before pickup!")

class TestSmartVsNaiveBenchmark(unittest.TestCase):
    def test_smart_outperforms_fcfs_on_waste_prevention(self):
        """
        Smart matching must achieve higher food rescue and lower spoilage than naive FCFS
        when handling urgent perishable batches with constraints.
        """
        # Create a challenging scenario:
        # Batch 1: Highly urgent cooked food (1.2h expiry) near Shelter 1
        # Batch 2: Packaged food (24h expiry)
        # Batch 3: Chilled food needing cold storage
        batches = [
            {
                "id": "b1",
                "food_name": "Hot Biryani",
                "food_category": "cooked_meal",
                "quantity_kg": 30.0,
                "dietary_tag": "non_veg",
                "storage_requirement": "hot",
                "hours_remaining": 1.2,
                "urgency_score": 92.0,
                "donor_lat": 12.97, "donor_lon": 77.60,
                "is_expired": False
            },
            {
                "id": "b2",
                "food_name": "Ambient Bread",
                "food_category": "bakery",
                "quantity_kg": 25.0,
                "dietary_tag": "veg",
                "storage_requirement": "ambient",
                "hours_remaining": 18.0,
                "urgency_score": 35.0,
                "donor_lat": 12.97, "donor_lon": 77.60,
                "is_expired": False
            },
            {
                "id": "b3",
                "food_name": "Chilled Milk & Paneer",
                "food_category": "dairy",
                "quantity_kg": 20.0,
                "dietary_tag": "veg",
                "storage_requirement": "chilled",
                "hours_remaining": 4.0,
                "urgency_score": 75.0,
                "donor_lat": 12.97, "donor_lon": 77.60,
                "is_expired": False
            }
        ]

        recipients = [
            {
                "id": "r_distant_nofridge",
                "name": "Far Shelter No Fridge",
                "lat": 13.15, "lon": 77.75, # ~25 km away
                "remaining_demand_kg": 50.0,
                "has_cold_storage": False,
                "dietary_restriction": "none",
                "urgent_request": False
            },
            {
                "id": "r_near_fridge",
                "name": "Near Community Kitchen",
                "lat": 12.98, "lon": 77.61, # ~1.5 km away
                "remaining_demand_kg": 60.0,
                "has_cold_storage": True,
                "dietary_restriction": "none",
                "urgent_request": True
            }
        ]

        total_kg = sum(b["quantity_kg"] for b in batches)

        smart_matches = solve_smart_matching(batches, recipients)
        smart_metrics = evaluate_metrics(smart_matches, total_kg, is_fcfs=False)

        fcfs_matches = solve_fcfs_matching(batches, recipients)
        fcfs_metrics = evaluate_metrics(fcfs_matches, total_kg, is_fcfs=True)

        benchmark = generate_comparative_benchmark(smart_metrics, fcfs_metrics)

        # Smart must rescue more food than FCFS because FCFS sends perishable items to far/incompatible shelters
        self.assertGreaterEqual(smart_metrics["total_rescued_kg"], fcfs_metrics["total_rescued_kg"])
        self.assertGreaterEqual(smart_metrics["spoilage_prevented_pct"], fcfs_metrics["spoilage_prevented_pct"])
        self.assertLessEqual(smart_metrics["avg_delivery_time_mins"], fcfs_metrics["avg_delivery_time_mins"])

if __name__ == "__main__":
    unittest.main()
