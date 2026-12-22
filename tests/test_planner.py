import os, unittest, json
from datetime import date
from unittest.mock import patch, MagicMock
from pydantic import ValidationError
from backend.planner import TripRequest,plan,DESTINATIONS,GRAPH

class PlannerTests(unittest.TestCase):
    def test_graph_compiled(self):
        self.assertTrue(hasattr(GRAPH,"invoke"))
    def test_balanced(self):
        r=plan(TripRequest());self.assertTrue(r["within_budget"]);self.assertEqual(r["total_cents"],80300);self.assertFalse(r["revised"]);self.assertEqual(len(r["days"]),3)
    def test_revision(self):
        r=plan(TripRequest(budget=620));self.assertTrue(r["within_budget"]);self.assertTrue(r["revised"]);self.assertEqual(r["initial_total_cents"],80300);self.assertEqual(r["total_cents"],61820);self.assertEqual([x["node"] for x in r["trace"]].count("validate"),2)
    def test_impossible(self):
        r=plan(TripRequest(budget=250));self.assertFalse(r["within_budget"]);self.assertEqual(r["total_cents"],51920);self.assertEqual(r["days"],[]);self.assertEqual(r["remaining_cents"],-26920)
    def test_fixed_cost_unchanged(self):
        a=plan(TripRequest());b=plan(TripRequest(budget=620))
        for key in ["lodging","meals","local_transport","round_trip"]:self.assertEqual(a["breakdown"][key],b["breakdown"][key])
    def test_party_rooms(self):
        r=plan(TripRequest(travelers=3,budget=5000,days=4));self.assertEqual(r["rooms"],2);self.assertEqual(r["nights"],3);self.assertEqual(r["breakdown"]["lodging"],2*3*9500)
    def test_single_day(self):
        r=plan(TripRequest(days=1,budget=5000));self.assertEqual(r["rooms"],0);self.assertEqual(r["breakdown"]["lodging"],0)
    def test_round_trip(self):
        a=plan(TripRequest(budget=5000,round_trip=0));b=plan(TripRequest(budget=5000,round_trip=200))
        self.assertEqual(b["total_cents"]-a["total_cents"],22000)
    def test_standard_lodging(self):
        r=plan(TripRequest(lodging="standard",budget=5000));self.assertEqual(r["breakdown"]["lodging"],31000)
    def test_dates(self):
        r=plan(TripRequest(start_date=date(2028,2,28),days=3,budget=5000));self.assertEqual([d["date"] for d in r["days"]],["2028-02-28","2028-02-29","2028-03-01"])
    def test_exact_budget(self):
        self.assertTrue(plan(TripRequest(budget=803))["within_budget"]);self.assertTrue(plan(TripRequest(budget=802))["revised"])
    def test_activities_match_catalog(self):
        r=plan(TripRequest(days=7,budget=5000));a=[x for d in r["days"] for x in d["activities"]]
        self.assertEqual(len({x["id"] for x in a}),len(a))
        catalog={row[0]:row[3]*100 for row in DESTINATIONS["chicago"]["activities"]}
        self.assertTrue(all(x["unit_cents"]==catalog[x["id"]] for x in a))
        self.assertEqual(sum(x["party_cents"] for x in a),r["breakdown"]["activities"])
    def test_relaxed(self):
        r=plan(TripRequest(pace="relaxed",budget=5000));self.assertTrue(all(len(x["activities"])<=1 for x in r["days"]))
    def test_invalid_request(self):
        for payload in [{"days":0},{"budget":0},{"travelers":7},{"destination":"unknown"},{"round_trip":-1},{"budget":30.2},{"interests":["food","food"]}]:
            with self.subTest(payload=payload), self.assertRaises(ValidationError):TripRequest(**payload)
    def test_offline_never_calls_llm(self):
        with patch("backend.planner.llm_order",side_effect=AssertionError("not expected")) as mock:
            self.assertEqual(plan(TripRequest())["mode_used"],"demo");mock.assert_not_called()
    def test_no_key_fallback(self):
        with patch.dict(os.environ,{"OPENAI_API_KEY":""}):
            self.assertEqual(plan(TripRequest(mode="ai"))["mode_used"],"fallback")
    def test_bad_llm_output_fallback(self):
        with patch("backend.planner.llm_order",return_value=["invented"]):
            self.assertEqual(plan(TripRequest(mode="ai"))["mode_used"],"fallback")
    def test_mocked_openai_ranking(self):
        order=[row[0] for row in reversed(DESTINATIONS["chicago"]["activities"])]
        fake=MagicMock();fake.responses.create.return_value.output_text=json.dumps({"order":order})
        with patch.dict(os.environ,{"OPENAI_API_KEY":"test-only-placeholder"}),patch("openai.OpenAI",return_value=fake):
            r=plan(TripRequest(mode="ai",budget=5000));self.assertEqual(r["mode_used"],"ai");self.assertEqual(r["days"][0]["activities"][0]["id"],order[0]);fake.responses.create.assert_called_once()
    def test_mock_invalid_json(self):
        fake=MagicMock();fake.responses.create.return_value.output_text="invalid"
        with patch.dict(os.environ,{"OPENAI_API_KEY":"test-only-placeholder"}),patch("openai.OpenAI",return_value=fake):
            self.assertEqual(plan(TripRequest(mode="ai"))["mode_used"],"fallback")
    def test_grid_invariants(self):
        for dest in DESTINATIONS:
            for budget in (100,620,1000,5000):
                for people in (1,3,6):
                    with self.subTest(dest=dest,budget=budget,people=people):
                        r=plan(TripRequest(destination=dest,budget=budget,travelers=people))
                        b=r["breakdown"];self.assertEqual(sum(b.values()),r["total_cents"])
                        self.assertEqual(b["reserve"],(sum(v for k,v in b.items() if k!="reserve")+9)//10)
                        self.assertEqual(r["within_budget"],r["total_cents"]<=budget*100)
                        self.assertEqual(bool(r["days"]),r["within_budget"])
                        self.assertLessEqual([x["node"] for x in r["trace"]].count("revise"),1)
