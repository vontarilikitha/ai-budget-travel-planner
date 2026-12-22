"""Synthetic scenario grid; check internal consistency, not real-world prices."""
from pathlib import Path
import sys,json,itertools
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from backend.planner import TripRequest,plan,DESTINATIONS
rows=[]
for dest,budget,travelers in itertools.product(DESTINATIONS,[100,620,1000,5000],[1,3,6]):
    r=plan(TripRequest(destination=dest,budget=budget,travelers=travelers))
    b=r["breakdown"]
    passed=(sum(b.values())==r["total_cents"] and b["reserve"]==(sum(v for k,v in b.items() if k!="reserve")+9)//10
        and r["within_budget"]==(r["total_cents"]<=budget*100) and bool(r["days"])==r["within_budget"] and sum(x["node"]=="revise" for x in r["trace"])<=1)
    rows.append(dict(destination=dest,budget_usd=budget,travelers=travelers,initial_cents=r["initial_total_cents"],final_cents=r["total_cents"],within_budget=r["within_budget"],revised=r["revised"],invariants_passed=passed))
report={"scope":"36 synthetic fixed-catalog scenarios; no live-price or itinerary-quality benchmark","scenarios":len(rows),"invariants_passed":sum(x["invariants_passed"] for x in rows),"within_budget":sum(x["within_budget"] for x in rows),"infeasible":sum(not x["within_budget"] for x in rows),"revised":sum(x["revised"] for x in rows),"rows":rows}
(ROOT/"results/evaluation.json").write_text(json.dumps(report,indent=2)+"\n")
print(json.dumps({k:v for k,v in report.items() if k!="rows"},indent=2))
assert all(x["invariants_passed"] for x in rows)
