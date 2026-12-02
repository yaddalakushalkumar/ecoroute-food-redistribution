"""
API Integration Tests for FastAPI Endpoints
Tests full HTTP lifecycle using Starlette/FastAPI TestClient.
"""

import unittest
from starlette.testclient import TestClient
from backend.main import app
from backend.database import init_db

class TestFoodRedistributionAPI(unittest.TestCase):
    def setUp(self):
        init_db(force_reset=True)
        self.client = TestClient(app)

    def test_health(self):
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "healthy")

    def test_get_network_state(self):
        res = self.client.get("/api/network")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertGreaterEqual(len(data["donors"]), 10)
        self.assertGreaterEqual(len(data["recipients"]), 8)
        self.assertGreaterEqual(len(data["volunteers"]), 6)
        self.assertGreaterEqual(len(data["batches"]), 10)

    def test_smart_matching_flow(self):
        res = self.client.post("/api/match/smart")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "success")
        self.assertGreater(data["matches_count"], 0)
        self.assertIn("routes", data)
        self.assertIn("metrics", data)
        self.assertGreater(data["metrics"]["total_rescued_kg"], 0)

    def test_fcfs_matching_flow(self):
        res = self.client.post("/api/match/fcfs")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "success")
        self.assertIn("metrics", data)

    def test_benchmark_comparison(self):
        res = self.client.post("/api/match/compare")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("smart", data)
        self.assertIn("fcfs", data)
        self.assertIn("differential", data)
        self.assertIn("chart_data", data)

    def test_create_donation(self):
        payload = {
            "donor_id": "don_1",
            "food_name": "Wedding Saffron Rice & Curry",
            "food_category": "cooked_meal",
            "quantity_kg": 25.0,
            "dietary_tag": "veg",
            "storage_requirement": "hot",
            "hours_remaining": 3.0,
            "total_shelf_life_hours": 6.0
        }
        res = self.client.post("/api/donations", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "success")
        self.assertEqual(data["batch"]["food_name"], "Wedding Saffron Rice & Curry")

    def test_surplus_spike_simulation(self):
        res = self.client.post("/api/simulate/spike")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "success")
        self.assertEqual(len(data["batches"]), 3)

if __name__ == "__main__":
    unittest.main()
