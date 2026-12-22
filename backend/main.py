from pathlib import Path
from dotenv import load_dotenv
import os
# Explicitly disable external LangSmith tracing by default for local privacy.
os.environ["LANGSMITH_TRACING"]="false"
os.environ["LANGCHAIN_TRACING_V2"]="false"
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from .planner import TripRequest,plan,DATA
ROOT=Path(__file__).resolve().parents[1]
load_dotenv(ROOT/".env",override=False)
app=FastAPI(title="Budget Travel Planner API",version="1.0.0",description="Illustrative estimates, not live quotes. All amounts in integer USD cents.")
@app.get("/api/health")
def health():return {"status":"ok","ai_configured":bool(os.getenv("OPENAI_API_KEY","").strip()),"pricing":"fictional demo allowances"}
@app.get("/api/destinations")
def destinations():return {"notice":DATA["notice"],"destinations":[{k:x[k] for k in ("id","name","region","description")} for x in DATA["destinations"]]}
@app.post("/api/plan")
def create_plan(request:TripRequest):return plan(request)
dist=ROOT/"frontend/dist"
if dist.is_dir():app.mount("/",StaticFiles(directory=dist,html=True),name="ui")
