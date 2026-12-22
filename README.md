# AI Budget Travel Planner

A full-stack portfolio project with an actual LangGraph orchestration workflow, an optional OpenAI ranking step, a deterministic integer-cent budgeting engine and a React interface. An independently rebuilt local demonstration; not a booking service or live travel-price provider.

## Technology

- **LangGraph:** estimate → rank → draft → validate → conditional revise → validate → finish
- **OpenAI API (optional):** ranks allowlisted activity IDs based on destination and interests. Model output is validated; invalid/unavailable output uses deterministic ordering instead. The model never generates prices, venue names or mathematical totals.
- **Python/Pydantic:** typed request validation and integer-cent budget arithmetic
- **FastAPI:** REST endpoints and generated OpenAPI documentation
- **React/Vite:** responsive trip builder, budget summaries, day-by-day itinerary, workflow trace, JSON export

## Workflow

```mermaid
flowchart TD
    A[Trip preferences] --> B[Estimate fixed allowances]
    B --> C[Rank catalog IDs: offline or optional AI]
    C --> D[Build draft]
    D --> E[Validate budget plus 10% contingency]
    E --> F{Within budget?}
    F -->|Yes| G[Return itinerary]
    F -->|No, first check| H[Revise activity selection]
    H --> E
    F -->|No, after revision| I[Return infeasible status and gap]
```

The revision step preserves lodging, meals, local transit and user-entered round-trip cost. It selects lower-cost activities where possible. If fixed costs plus reserve are already over budget, it returns the minimum estimated cost and **no feasible itinerary**, not an invented cheaper price. There is no more than one revision.
## AI-Powered Planning Mode

The original project incorporated LLM-based itinerary planning
using OpenAI and LangGraph.

The updated implementation supports two planning modes:

### AI Mode
- Uses the OpenAI API to rank activities based on destination
  and user preferences.
- Uses LangGraph to orchestrate itinerary generation,
  budget validation, and conditional revision.
- Validates model-generated activity selections against
  a predefined catalog.
- Falls back to deterministic planning if the AI service
  is unavailable.

### Offline Demo Mode
- Requires no API key or paid API calls.
- Uses deterministic activity selection while retaining
  the LangGraph orchestration and budget validation workflow.
- Supports reproducible testing using illustrative travel
  cost estimates.

The current portfolio demonstration uses offline mode.
The optional AI integration is retained for users who
configure their own OpenAI API credentials.

The updated AI integration has been tested with mocked
responses; live API execution was not repeated for this release.

## Run locally (Mac / Windows / Linux)

Python 3.12 and Node.js 20+ recommended (verified on Python 3.12 / Node 24). No API key is needed for offline demo mode.

```bash
conda create -n travel_portfolio python=3.12 -y
conda activate travel_portfolio
conda install -c conda-forge nodejs -y
python -m pip install -r requirements.txt
cd frontend
npm ci
npm run build
cd ..
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Open http://127.0.0.1:8000. API documentation at http://127.0.0.1:8000/docs. The built React app is served by FastAPI from the same origin. Development mode: run the backend and `npm run dev` in separate terminals.

## Optional AI ranking

Only if you intentionally want to call a paid external API:

1. Copy `.env.example` to `.env`. Add your own OpenAI API key and confirm the model is available to your account; the default model name is configurable.
2. Restart FastAPI, select **Optional AI ranking** and generate a plan. The request sends the selected city, interests and fictional catalog activity IDs/names/categories; it does not send your budget, dates, traveler count or any personal identity information.
3. The model returns a complete permit-listed ID permutation. Invalid, unavailable or timed-out results fall back to offline sorting. Server-side math independently checks budget.
4. The live API was not invoked for this release. Mocked valid/invalid responses were tested. Never commit `.env`; avoid committing API keys, personal itineraries or real booking information. Only use localhost; no authentication or public deployment hardening.

## Try three scenarios

The example buttons set Chicago, April 15 2027, 3 days, 2 travelers, economy lodging, balanced pace, culture and landmarks, zero round-trip allowance.

| Scenario | Party budget | Draft | Final estimate | Outcome |
|---|---:|---:|---:|---|
| Balanced | $850 | $803.00 | $803.00 | Within budget |
| Tight | $620 | $803.00 | $618.20 | Revised and within budget |
| Infeasible | $250 | $803.00 | $519.20 | Fixed-cost floor exceeds budget by $269.20 |

The estimates are **synthetic planning allowances**, not historical/current market prices.

## Budget methodology

- USD, total party. Inputs in whole USD; calculations in integer cents.
- Lodging = illustrative room/night rate × ceiling(travelers / 2) × (days − 1).
- Meals and local transport = daily cost per traveler × days × travelers.
- Round-trip allowance is entered by the user; zero excludes airfare or intercity transport.
- Activities = catalog per-person allowance × travelers; unique activities only, up to one or two per day depending on pace.
- Contingency = 10% of all pre-reserve costs, rounded up to the next cent. Total = sum of costs plus contingency.
- All destination labels, activities and allowances describe hypothetical examples; no specific businesses, schedules, taxes, real tickets, opening hours, routing or availability are verified. Shopping purchases and unlisted expenses are not independently estimated. Confirm actual trip prices and availability independently.
- No hotel/flight inventory, live web retrieval, map or booking integration. Dates are used only to label days.

## Tests and scenario evaluation

```bash
python -m unittest discover -s tests -v
python scripts/evaluate.py
```

- **25 automated tests passed** (graph, request validation, dates, cost math, infeasible handling, revision, mocked optional AI integration, API).
- **36/36 synthetic scenario runs satisfied internal invariants**: totals reconciled, contingency correct, budget status consistent, no infeasible itinerary, bounded revision.
- 17/36 within the estimated budget; 19/36 infeasible; 22/36 triggered revision, including infeasible cases. These are scenario outcomes, not a population estimate or travel planning accuracy measurement.
- React production build succeeded. The bundled evaluation JSON reports actual executed synthetic scenarios.

## Screenshots

### Travel Planner
![Trip Planner](docs/screenshots/trip-planner.png)

### Generated Itinerary
![Itinerary](docs/screenshots/itinerary.png)

### Budget Breakdown
![Budget Breakdown](docs/screenshots/budget-breakdown.png)

### Budget Revision
![Budget Revision](docs/screenshots/budget-revision.png)

### Budget Validation
![Budget Validation](docs/screenshots/budget-validation.png)

### LangGraph Workflow
![Workflow Trace](docs/screenshots/workflow-trace.png)

### FastAPI Documentation
![API Documentation](docs/screenshots/api-documentation.png)

## Structure

- `backend/` — FastAPI, LangGraph nodes and deterministic planning rules
- `data/` — three fictional destination catalogs
- `frontend/` — React trip builder and result views
- `tests/` — offline unit and API tests
- `scripts/` — scenario evaluation and publication scan
- `results/` — executed scenario evidence
- `docs/` — release audit
