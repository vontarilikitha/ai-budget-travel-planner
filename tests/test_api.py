import unittest
from fastapi.testclient import TestClient
from backend.main import app
class ApiTests(unittest.TestCase):
    def setUp(self):self.client=TestClient(app)
    def tearDown(self):self.client.close()
    def test_health(self):
        r=self.client.get("/api/health");self.assertEqual(r.status_code,200);self.assertEqual(r.json()["status"],"ok")
    def test_catalog(self):
        r=self.client.get("/api/destinations").json();self.assertEqual(len(r["destinations"]),3);self.assertIn("fictional",r["notice"].lower())
    def test_plan(self):
        r=self.client.post("/api/plan",json={"budget":620});self.assertEqual(r.status_code,200);self.assertTrue(r.json()["revised"]);self.assertTrue(r.json()["within_budget"])
    def test_infeasible(self):
        r=self.client.post("/api/plan",json={"budget":250});self.assertEqual(r.status_code,200);self.assertFalse(r.json()["within_budget"])
    def test_bad_request(self):
        self.assertEqual(self.client.post("/api/plan",json={"days":0}).status_code,422)
